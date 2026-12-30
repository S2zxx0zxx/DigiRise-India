import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {build} from 'esbuild';

test('actual workerd D1 binding accepts an atomic lead, deduplicates retries and protects rejected records',async(t)=>{
  const {outputFiles}=await build({entryPoints:['src/index.mjs'],bundle:true,platform:'browser',format:'esm',write:false});
  let captchaCalls=0;
  const origin='https://www.digiriseindia.tech';
  const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:outputFiles[0].text,compatibilityDate:'2026-12-17',d1Databases:{DB:'gateway-runtime-test'},bindings:{INTAKE_ENABLED:'true',TURNSTILE_SECRET:'local-synthetic-only',INTAKE_HMAC_KEY:'local-synthetic-only-never-prod-000000',ALLOWED_ORIGINS:origin},outboundService:async(request)=>{
    assert.equal(request.url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');captchaCalls++;
    const payload=await request.json();
    if(payload.response==='reject-token')return Response.json({success:false,'error-codes':['timeout-or-duplicate']});
    return Response.json({success:true,hostname:'www.digiriseindia.tech',action:'lead_intake',challenge_ts:new Date().toISOString()});
  }}));
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database('DB');
  // Runtime D1 exec expects one statement per line; use a proper statement migration helper from Miniflare's D1 SQLite engine.
  const sql=await readFile(new URL('../migrations/0001_intake.sql',import.meta.url),'utf8');
  const statements=sql.replace(/^--.*$/gm,'').trim().split(/(?<=;)\s*\n(?=(?:CREATE|PRAGMA)\s)/).filter(Boolean);
  for(const stmt of statements)await db.prepare(stmt).run();
  const providerSql=await readFile(new URL('../migrations/0002_provider_attempt.sql',import.meta.url),'utf8');
  for(const stmt of providerSql.replace(/^--.*$/gm,'').trim().split(/(?<=;)\s*\n(?=(?:ALTER|CREATE)\s)/).filter(Boolean))await db.prepare(stmt).run();
  const base={kind:'project',name:'Synthetic',email:'synthetic@example.invalid',message:'Synthetic workerd test',marketingConsent:false,noticeVersion:'DR-LEADS-001',turnstileToken:'ok-token'};
  const id=crypto.randomUUID();
  const submit=(body=base,key=id)=>mf.dispatchFetch('https://api.digiriseindia.tech/api/v1/leads',{method:'POST',headers:{Origin:origin,'CF-Connecting-IP':'192.0.2.55','Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(body)});
  const a=await submit();assert.equal(a.status,201,await a.clone().text());const accepted=await a.json();
  // Exercise the additive migration against populated, nontrivial D1 outbox state.
  await db.prepare("UPDATE integration_outbox SET status='done',attempt_count=1,last_outcome='acknowledged',completed_at=?,provider_reference='hubspot:deal:synthetic' WHERE destination='hubspot'").bind(Date.now()).run();
  const oldRows=(await db.prepare('SELECT * FROM integration_outbox ORDER BY id').all()).results;
  const portalSql=await readFile(new URL('../migrations/0003_portal_projection.sql',import.meta.url),'utf8');
  const portalStatements=portalSql.split(/^-- step \d+\s*$/gm).slice(1).map(x=>x.trim());
  assert.equal(portalStatements.length,9);
  await db.batch(portalStatements.map(stmt=>db.prepare(stmt)));
  const preserved=(await db.prepare("SELECT * FROM integration_outbox WHERE destination!='portal' ORDER BY id").all()).results;
  assert.deepEqual(preserved,oldRows);
  assert.equal(await db.prepare("SELECT COUNT(*) AS n FROM integration_outbox WHERE destination='portal' AND status='pending'").first('n'),1);
  const b=await submit({...base,turnstileToken:'another-token'});assert.equal(b.status,200);assert.equal((await b.json()).reference,accepted.reference);
  const c=await submit({...base,turnstileToken:'reject-token'},crypto.randomUUID());assert.equal(c.status,403);
  assert.equal(captchaCalls,2);
  for(const [table,count] of [['leads',1],['contacts',1],['integration_outbox',5],['lead_audit',1],['lead_consent',1]])assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM '+table).first('n'),count);
  const d=await submit({...base,turnstileToken:'new-after-migration'},crypto.randomUUID());assert.equal(d.status,201);assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM integration_outbox').first('n'),10);
});
