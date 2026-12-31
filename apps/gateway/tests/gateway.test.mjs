import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handle} from '../src/index.mjs';
import {estimate,validateLead} from '../src/contract.mjs';
import {claimRate} from '../src/store.mjs';
import {leaseJob,settleJob,sweepOutbox} from '../src/outbox.mjs';

class D1Shim {
  constructor(){this.db=new DatabaseSync(':memory:');this.db.exec(readFileSync(new URL('../migrations/0001_intake.sql',import.meta.url),'utf8'));this.db.exec(readFileSync(new URL('../migrations/0002_provider_attempt.sql',import.meta.url),'utf8'));this.db.exec(readFileSync(new URL('../migrations/0003_portal_projection.sql',import.meta.url),'utf8'));this.db.exec(readFileSync(new URL('../migrations/0004_signed_webhooks.sql',import.meta.url),'utf8'));this.db.exec(readFileSync(new URL('../migrations/0005_followup_queue.sql',import.meta.url),'utf8'));this.failAfterCommit=false;this.failOutbox=false}
  prepare(sql){
    const db=this.db;
    const make=(args)=>{
      function all(){const statement=db.prepare(sql);return statement.all(...args)}
      function run(){const statement=db.prepare(sql);const result=statement.run(...args);return {success:true,meta:{changes:Number(result.changes)},results:[]}}
      const exec=()=>/^\s*SELECT\b/i.test(sql)||/\bRETURNING\b/i.test(sql)?{success:true,results:all(),meta:{changes:0}}:run();
      return {bind:(...params)=>make(params),exec,first:async()=>all()[0]??null,run:async()=>exec()};
    };return make([]);
  }
  async batch(statements){
    this.db.exec('BEGIN');
    let result;
    try {result=statements.map(s=>s.exec());this.db.exec('COMMIT')}catch(e){this.db.exec('ROLLBACK');throw e}
    if(this.failAfterCommit&&statements.length===3){this.failAfterCommit=false;throw new Error('lost reply')}
    return result;
  }
  count(table){return this.db.prepare('SELECT COUNT(*) AS n FROM '+table).get().n}
}
const origin='https://www.digiriseindia.tech';
const data={kind:'project',name:'Synthetic Test',email:'synthetic@example.invalid',message:'Synthetic only',wings:['Digital','Media'],marketingConsent:false,noticeVersion:'DR-LEADS-001',turnstileToken:'synthetic-test-token'};
function fixture(){
  const db=new D1Shim(), env={DB:db,INTAKE_ENABLED:'true',TURNSTILE_SECRET:'synthetic',INTAKE_HMAC_KEY:'synthetic-test-secret-only-32-bytes!!',ALLOWED_ORIGINS:origin};
  let captchaCalls=0;
  const fetcher=async(url,init)=>{captchaCalls++;assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');assert.equal(init.method,'POST');return Response.json({success:true,hostname:'www.digiriseindia.tech',action:'lead_intake',challenge_ts:new Date().toISOString()})};
  const logger={warn(){}};
  const key=()=>crypto.randomUUID();
  const request=(body=data,id=key(),opts={})=>new Request('https://api.digiriseindia.tech/api/v1/leads',{method:'POST',headers:{Origin:origin,'CF-Connecting-IP':'192.0.2.50','Content-Type':'application/json','Idempotency-Key':id},body:JSON.stringify(body),...opts});
  const post=(body=data,id=key(),opts={})=>handle(request(body,id,opts),env,{fetcher,logger});
  return {db,env,fetcher,logger,key,request,post,calls:()=>captchaCalls};
}
test('durable write and outbox are committed before accepted reference',async()=>{
  const f=fixture();const res=await f.post();assert.equal(res.status,201);
  const body=await res.json();assert.match(body.reference,/^DR-[a-f0-9-]{36}$/);assert.equal(body.status,'accepted');
  assert.equal(f.db.count('leads'),1);assert.equal(f.db.count('contacts'),1);assert.equal(f.db.count('integration_outbox'),5);assert.equal(f.db.count('lead_consent'),1);assert.equal(f.db.count('lead_audit'),1);
  const row=f.db.db.prepare('SELECT payload_json FROM leads').get();assert.ok(!row.payload_json.includes('turnstile')&&!row.payload_json.includes('192.0.2.50'));assert.equal(res.headers.get('Cache-Control'),'no-store, private');
  assert.equal(f.db.db.prepare('SELECT marketing FROM lead_consent').get().marketing,0);
});
test('identical and normalized retries use one accepted record and no repeated CAPTCHA',async()=>{
  const f=fixture(),id=f.key();const a=await f.post(data,id);const b=await f.post({...data,email:data.email.toUpperCase(),wings:[...data.wings].reverse(),turnstileToken:'fresh-captcha'},id);assert.equal(b.status,200);assert.equal((await a.json()).reference,(await b.json()).reference);assert.equal(f.calls(),1);assert.equal(f.db.count('leads'),1);assert.equal(f.db.count('integration_outbox'),5);
});
test('conflicting key fails without extra contact or outbox',async()=>{
  const f=fixture(),id=f.key();await f.post(data,id);
  const res=await f.post({...data,email:'other@example.invalid'},id);assert.equal(res.status,409);assert.equal(f.db.count('contacts'),1);assert.equal(f.db.count('leads'),1);assert.equal(f.calls(),1);
});
test('concurrent key retries create only one lead',async()=>{
  const f=fixture(),id=f.key();
  const result=await Promise.all([f.post(data,id),f.post(data,id)]);assert.deepEqual(result.map(x=>x.status).sort(),[200,201]);assert.equal(f.db.count('leads'),1);assert.equal(f.db.count('integration_outbox'),5);
});
test('Cloudflare eventual-consistency token replay across different keys cannot create second lead',async()=>{
  const f=fixture();assert.equal((await f.post()).status,201);assert.equal((await f.post({...data,email:'other@example.invalid'})).status,403);assert.equal(f.db.count('contacts'),1);assert.equal(f.db.count('leads'),1);
});
test('same normalized email, new token and submission reuses contact without silently changing first contact details',async()=>{
  const f=fixture();await f.post();await f.post({...data,turnstileToken:'other-token',name:'Different Name'});assert.equal(f.db.count('leads'),2);assert.equal(f.db.count('contacts'),1);assert.equal(f.db.db.prepare('SELECT name FROM contacts').get().name,data.name);
});
test('transaction failure leaves no accepted lead, contact, consent or outbox',async()=>{
  const f=fixture();f.db.db.exec("CREATE TRIGGER reject_outbox BEFORE INSERT ON integration_outbox BEGIN SELECT RAISE(ABORT,'synthetic failure'); END;");
  const res=await f.post();assert.equal(res.status,503);for(const table of ['contacts','leads','integration_outbox','lead_consent','lead_audit'])assert.equal(f.db.count(table),0);
});
test('response lost after durable commit, retry returns original safe reference',async()=>{
  const f=fixture(), id=f.key();f.db.failAfterCommit=true;const a=await f.post(data,id);assert.equal(a.status,503);assert.equal(f.db.count('leads'),1);const b=await f.post({...data,turnstileToken:'new-token'},id);assert.equal(b.status,200);assert.equal((await b.json()).reference,f.db.db.prepare('SELECT public_reference FROM leads').get().public_reference);assert.equal(f.db.count('integration_outbox'),5);
});
test('missing config, spoofed origin, wrong HTTP method, invalid body/content type and malformed id fail closed',async()=>{
  const f=fixture();const r=f.request();
  assert.equal((await handle(r,{...f.env,INTAKE_ENABLED:'false'},{logger:f.logger})).status,503);
  assert.equal((await f.post(data,f.key(),{headers:{Origin:'https://evil.example.invalid','Content-Type':'application/json','Idempotency-Key':f.key()}})).status,403);
  const get=await handle(new Request('https://api.digiriseindia.tech/api/v1/leads',{headers:{Origin:origin}}),f.env,{logger:f.logger});assert.equal(get.status,405);
  assert.equal((await f.post({...data,clientPrice:1})).status,400);
  assert.equal((await f.post({...data,message:'x'.repeat(20000)})).status,400);
  assert.equal((await f.post(data,'short')).status,400);
  assert.equal(f.db.count('leads'),0);
});
test('CORS preflight narrowly authorizes only intended method and headers',async()=>{
  const f=fixture();
  const make=(origin, method='POST',headers='content-type, idempotency-key')=>new Request('https://api.digiriseindia.tech/api/v1/leads',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':method,'Access-Control-Request-Headers':headers}});
  const res=await handle(make(origin),f.env);assert.equal(res.status,204);assert.equal(res.headers.get('Access-Control-Allow-Origin'),origin);
  assert.equal((await handle(make('https://evil.example.invalid'),f.env)).status,403);
  assert.equal((await handle(make(origin,'GET'),f.env)).status,405);
  assert.equal((await handle(make(origin,'POST','authorization'),f.env)).status,403);
});
test('Turnstile denies expired/wrong-action/wrong-host/failure and outages',async()=>{
  const base={success:true,hostname:'www.digiriseindia.tech',action:'lead_intake',challenge_ts:new Date().toISOString()};
  for(const [payload,status] of [[{...base,challenge_ts:new Date(Date.now()-600000).toISOString()},403],[{...base,action:'other'},403],[{...base,hostname:'evil.example.invalid'},403],[{success:false,'error-codes':['timeout-or-duplicate']},403],[{success:false,'error-codes':['internal-error']},503]]) {
    const f=fixture();const res=await handle(f.request(),f.env,{fetcher:async()=>Response.json(payload),logger:f.logger});assert.equal(res.status,status);assert.equal(f.db.count('leads'),0);
  }
  const f=fixture();assert.equal((await handle(f.request(),f.env,{fetcher:async()=>{throw new Error('synthetic timeout')},logger:f.logger})).status,503);
});
test('mutable rates ignored and approved catalog estimate uses exact paise',()=>{
  const plan=validateLead({...data,kind:'plan',planId:'growth',tenure:12});const e=estimate(plan.data);assert.equal(e.contractSubtotalMinor,49199000);assert.equal(e.nonbinding,true);
  const cart=validateLead({...data,kind:'cart',serviceIds:['s1-1']});assert.equal(estimate(cart.data).monthlySubtotalMinor,1500000);
  for(const x of [{...data,kind:'plan',planId:'invented',tenure:3},{...data,kind:'cart',serviceIds:['s1-1','s1-1']},{...data,kind:'plan',planId:'growth',tenure:2},{...data,website:'javascript:alert(1)'}])assert.throws(()=>validateLead(x),/invalid_input/);
});
test('bounded request rate rejects repeated requests before provider call',async()=>{
  const f=fixture();for(let i=0;i<10;i++){assert.equal((await f.post({...data,turnstileToken:'token'+i})).status,201)}
  const res=await f.post({...data,turnstileToken:'token10'});assert.equal(res.status,429);assert.equal(f.calls(),10);assert.ok(res.headers.get('Retry-After'));
});
test('quota circuit breaker is global, not only IP based',async()=>{
  const f=fixture(),now=Date.now();assert.equal(await claimRate(f.db,'one',now,{ipLimit:1,globalLimit:2}),true);assert.equal(await claimRate(f.db,'two',now,{ipLimit:1,globalLimit:2}),true);assert.equal(await claimRate(f.db,'three',now,{ipLimit:1,globalLimit:2}),false);
});
test('outbox only marks acknowledged job done, retries quota, ignores stale leases; disabled adapters stay pending',async()=>{
  const f=fixture();await f.post();
  const now=Date.now()+1000;
  assert.equal(await sweepOutbox(f.db,{},now),0);
  const first=await leaseJob(f.db,'hubspot',now);assert.ok(first);assert.equal(await leaseJob(f.db,'hubspot',now),null);
  await settleJob(f.db,first,{ok:false,code:'quota',retryAfterMs:600000},now);
  const row=f.db.db.prepare("SELECT status,next_retry_at FROM integration_outbox WHERE destination='hubspot'").get();assert.equal(row.status,'pending');assert.equal(row.next_retry_at,now+600000);
  assert.equal(await leaseJob(f.db,'hubspot',now+300000),null);
  const second=await leaseJob(f.db,'hubspot',now+600000);assert.ok(second);
  await settleJob(f.db,first,{ok:true,reference:'stale-ack'},now+600001);assert.equal(f.db.db.prepare("SELECT status FROM integration_outbox WHERE destination='hubspot'").get().status,'leased');
  await settleJob(f.db,second,{ok:true,reference:'synthetic_provider_1'},now+600002);assert.equal(f.db.db.prepare("SELECT status FROM integration_outbox WHERE destination='hubspot'").get().status,'done');
  const processed=await sweepOutbox(f.db,{sheets:async job=>{assert.equal(job.data.email,data.email);assert.ok(job.contactId);return {ok:true,reference:'synthetic_sheet_reference'}}},now+700000);assert.equal(processed,1);
  assert.equal(f.db.db.prepare("SELECT COUNT(*) AS n FROM integration_outbox WHERE status='pending'").get().n,3);
});

const qaOrigin='http://127.0.0.1:8765',qaToken='synthetic-only-qa-key-000000000000000000000000000001',qaEmail='owner-test@example.invalid';
function qaFixture(){
  const f=fixture();
  f.db.db.exec(readFileSync(new URL('../migrations/0006_privacy_review.sql',import.meta.url),'utf8'));
  const now=Date.now(),env={...f.env,INTAKE_ENABLED:'false',OUTBOX_ENABLED:'false',HUBSPOT_ENABLED:'false',ALLOWED_ORIGINS:'',QA_OWNER_ENABLED:'true',QA_OWNER_ORIGIN:qaOrigin,QA_OWNER_HOST:'digirise-intake-candidate.qa-example.workers.dev',QA_OWNER_EMAIL:qaEmail,QA_OWNER_SECRET:qaToken,QA_OWNER_START:new Date(now-1000).toISOString(),QA_OWNER_END:new Date(now+120000).toISOString(),HUBSPOT_ACCESS_TOKEN:'synthetic-crm-token-only'};
  const calls=[];let exists=false;
  const mock=async(url,init)=>{
    calls.push({url,method:init.method});
    if(url.includes('siteverify'))return Response.json({success:true,hostname:'127.0.0.1',action:'lead_intake',challenge_ts:new Date().toISOString()});
    assert.ok(url.startsWith('https://api.hubapi.com/crm/v3/objects/contacts'));if(init.method==='POST'){const data=JSON.parse(init.body).properties;assert.equal(data.email,qaEmail);assert.deepEqual(Object.keys(data).sort(),['email','firstname','lastname']);exists=true;return Response.json({id:'99'},{status:201});}
    return exists?Response.json({id:'99',archived:false,properties:{email:qaEmail}}):Response.json({message:'not found'},{status:404});
  };
  const submit=(changes={},opts={})=>handle(new Request('https://digirise-intake-candidate.qa-example.workers.dev/api/internal/qa/website-inquiry',{method:'POST',headers:{Origin:qaOrigin,'CF-Connecting-IP':'192.0.2.55','Content-Type':'application/json',Authorization:'Bearer '+qaToken,...opts.headers},body:JSON.stringify({turnstileToken:'synthetic-qa-challenge',consent:true,...opts.body})}),{...env,...changes},{logger:f.logger,fetcher:opts.fetcher??mock});
  return {...f,env,submit,calls,setExisting:()=>{exists=true}};
}
test('private QA rejects wrong key, origin, expired or oversized window, default-off and other provider flags before egress',async()=>{
  const f=qaFixture();
  for(const [changes,opts] of [[{QA_OWNER_ENABLED:'false'},{}],[{}, {headers:{Authorization:'Bearer '+ 'x'.repeat(43)}}],[{}, {headers:{Origin:'https://other.example.invalid'}}],[{QA_OWNER_START:new Date(Date.now()-120000).toISOString(),QA_OWNER_END:new Date(Date.now()-1000).toISOString()},{}],[{QA_OWNER_END:new Date(Date.now()+3600000).toISOString()},{}],[{INTAKE_ENABLED:'true'},{}],[{BREVO_ENABLED:'true'},{}],[{HUBSPOT_NOTICE_VERIFIED:'true'},{}],[{ALLOWED_ORIGINS:'https://public.example.invalid'},{}]])assert.equal((await f.submit(changes,opts)).status,404);
  assert.equal((await f.submit({}, {body:{email:'other@example.invalid'}})).status,400);
  assert.equal((await f.submit({}, {body:{consent:false}})).status,400);
  assert.equal(f.calls.length,0);assert.equal(f.db.count('leads'),0);assert.equal(f.db.count('intake_rate'),0);
});
test('private QA requires valid real challenge hostname/action and does not write rejected lead',async()=>{
  const f=qaFixture();let called=0;
  const bad=async()=>{called++;return Response.json({success:true,hostname:'other.example.invalid',action:'lead_intake',challenge_ts:new Date().toISOString()})};
  assert.equal((await f.submit({}, {fetcher:bad})).status,403);assert.equal(called,1);assert.equal(f.db.count('leads'),0);
});
test('one private owner QA accepts a labeled lead, verifies one contact only, never sends other jobs or replays',async()=>{
  const f=qaFixture();
  // A historical ordinary lead in the same staging D1 must not be leased or transmitted by QA.
  await f.post();const old=f.db.db.prepare("SELECT * FROM integration_outbox ORDER BY id").all();
  const first=await f.submit();assert.equal(first.status,201,await first.clone().text());const receipt=await first.json();assert.equal(receipt.crm,'contact_verified');
  const repeat=await f.submit();assert.equal(repeat.status,200);assert.deepEqual(await repeat.json(),receipt);
  assert.equal(f.calls.filter(x=>x.url.includes('siteverify')).length,1);assert.equal(f.calls.filter(x=>x.method==='POST'&&x.url.includes('hubapi')).length,1);
  assert.ok(f.calls.every(x=>x.url.includes('siteverify')||x.url.includes('/objects/contacts')));
  const lead=f.db.db.prepare("SELECT id,request_key,payload_json FROM leads WHERE request_key LIKE 'qa:%'").get();assert.equal(lead.id,receipt.reference.slice(3));assert.match(lead.request_key,/^qa:[a-f0-9]{64}$/);assert.equal(JSON.parse(lead.payload_json).marketingConsent,false);
  const rows=f.db.db.prepare("SELECT destination,status,last_outcome,provider_reference FROM integration_outbox WHERE lead_id=? ORDER BY destination").all(lead.id);
  assert.equal(rows.length,5);assert.ok(rows.every(x=>x.status==='dead'));assert.equal(rows.find(x=>x.destination==='hubspot').provider_reference,'hubspot:contact:99');assert.equal(rows.find(x=>x.destination==='hubspot').last_outcome,'contact_only');assert.ok(rows.filter(x=>x.destination!=='hubspot').every(x=>x.provider_reference===null&&x.last_outcome==='manual_review'));
  assert.deepEqual(f.db.db.prepare("SELECT * FROM integration_outbox WHERE lead_id<>? ORDER BY id").all(lead.id),old);
  assert.equal(f.db.db.prepare("SELECT actor FROM lead_audit WHERE lead_id=?").get(lead.id).actor,'private_owner_qa');
  assert.equal(await leaseJob(f.db,'hubspot',Date.now(),{contactOnly:true,qaRequestKey:lead.request_key}),null);
});
test('private owner QA reuses existing exact CRM identity without update or POST',async()=>{
  const f=qaFixture();f.setExisting();const response=await f.submit();assert.equal(response.status,201,await response.clone().text());assert.equal((await response.json()).crm,'contact_verified');assert.deepEqual(f.calls.filter(x=>x.url.includes('hubapi')).map(x=>x.method),['GET']);
});
test('private owner QA ambiguous CRM response remains visibly pending review and never retries provider',async()=>{
  const f=qaFixture();let attempts=0;const fetcher=async(url)=>{if(url.includes('siteverify'))return Response.json({success:true,hostname:'127.0.0.1',action:'lead_intake',challenge_ts:new Date().toISOString()});attempts++;return Response.json({bad:true},{status:500})};
  const first=await f.submit({}, {fetcher});assert.equal(first.status,201);assert.equal((await first.json()).crm,'pending_review');
  const second=await f.submit({}, {fetcher});assert.equal(second.status,200);assert.equal((await second.json()).crm,'pending_review');assert.equal(attempts,1);
});

test('public audit-only admission rejects other kinds, marketing and undeclared fields before CAPTCHA or storage',async()=>{
  const f=fixture();f.env.PUBLIC_AUDIT_ONLY='true';
  const audit={kind:'audit',name:'Synthetic Person',email:'synthetic@example.invalid',message:'Synthetic business',marketingConsent:false,noticeVersion:'DR-LEADS-001',turnstileToken:'synthetic-token'};
  for(const input of [{...audit,kind:'project'},{...audit,marketingConsent:true},{...audit,phone:'1234567890'},{...audit,message:' '},{...audit,turnstileToken:undefined},{...audit,noticeVersion:'wrong'}])assert.equal((await f.post(input)).status,400);
  assert.equal(f.calls(),0);assert.equal(f.db.count('leads'),0);assert.equal(f.db.count('contacts'),0);
  const id=f.key();assert.equal((await f.post(audit,id)).status,201);assert.equal((await f.post({...audit,turnstileToken:'retry'},id)).status,200);
  assert.equal(f.calls(),1);assert.equal(f.db.count('leads'),1);assert.equal(f.db.count('integration_outbox'),5);
  assert.equal(f.db.db.prepare('SELECT marketing FROM lead_consent').get().marketing,0);
  const generic=fixture();assert.equal((await generic.post()).status,201);
});
