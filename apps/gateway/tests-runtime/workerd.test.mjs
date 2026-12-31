import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {build} from 'esbuild';
import {createHmac} from 'node:crypto';
import {planFollowups} from '../src/followup.mjs';
import {createProviderAdapters} from '../src/providers.mjs';
import {sweepOutbox} from '../src/outbox.mjs';

test('actual workerd D1 binding accepts an atomic lead, deduplicates retries and protects rejected records',async(t)=>{
  const {outputFiles}=await build({entryPoints:['src/index.mjs'],bundle:true,platform:'browser',format:'esm',write:false});
  let captchaCalls=0;
  const origin='https://www.digiriseindia.tech';
  const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:outputFiles[0].text,compatibilityDate:'2026-12-17',d1Databases:{DB:'gateway-runtime-test'},bindings:{INTAKE_ENABLED:'true',TURNSTILE_SECRET:'local-synthetic-only',INTAKE_HMAC_KEY:'local-synthetic-only-never-prod-000000',ALLOWED_ORIGINS:origin,CALENDLY_WEBHOOK_ENABLED:'true',CALENDLY_WEBHOOK_SECRET:'synthetic-calendly-signing-key-12345678',CALENDLY_CREATOR_URI:'https://api.calendly.com/users/synthetic_owner_001',CALENDLY_HOST_USER_URI:'https://api.calendly.com/users/synthetic_owner_001',CALENDLY_EVENT_TYPE_URI:'https://api.calendly.com/event_types/synthetic_consult_001',TALLY_WEBHOOK_ENABLED:'true',TALLY_WEBHOOK_SECRET:'synthetic-tally-signing-key-only-12345678',TALLY_FORM_ID:'synthetic_form_001',TALLY_INQUIRY_KIND:'feedback',TALLY_NAME_FIELD:'question_nameField',TALLY_EMAIL_FIELD:'question_emailField',TALLY_MESSAGE_FIELD:'question_messageField',TALLY_NOTICE_FIELD:'question_noticeField',TALLY_NOTICE_OPTION_ID:'synthetic_notice_001',TALLY_NOTICE_VERSION:'DR-LEADS-001',TALLY_DAILY_ATTEMPTS:'2',FOLLOWUP_STOP_RELAY_ENABLED:'true',DR_FOLLOWUP_STOP_RELAY_SECRET:'synthetic-followup-stop-relay-key-12345678',PRIVACY_REVIEW_ENABLED:'true',DR_PRIVACY_REVIEW_SECRET:'synthetic-privacy-review-secret-12345678'},outboundService:async(request)=>{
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
  const old='synthetic-historical-id';
  await db.prepare('INSERT INTO contacts VALUES (?,?,?,?,?)').bind('historical-contact','historical-email-key','historical@example.invalid','Synthetic history',new Date().toISOString()).run();
  await db.prepare('INSERT INTO leads(id,public_reference,contact_id,kind,request_key,request_fingerprint,turnstile_key,payload_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(old,'DR-'+old,'historical-contact','contact','old-request','old-fingerprint','old-token',JSON.stringify({noticeVersion:'DR-LEADS-001',marketingConsent:false}),new Date().toISOString()).run();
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
  const webhookSql=await readFile(new URL('../migrations/0004_signed_webhooks.sql',import.meta.url),'utf8');
  await db.batch(webhookSql.split(/^-- step \d+\s*$/gm).slice(1).map(stmt=>db.prepare(stmt.trim())));
  const followupSql=await readFile(new URL('../migrations/0005_followup_queue.sql',import.meta.url),'utf8');
  await db.batch(followupSql.split(/^-- step \d+\s*$/gm).slice(1).map(stmt=>db.prepare(stmt.trim())));
  assert.equal(await db.prepare('SELECT intake_source FROM leads WHERE id=?').bind(old).first('intake_source'),'native');
  const a=await submit();assert.equal(a.status,201,await a.clone().text());const accepted=await a.json();
  const b=await submit({...base,turnstileToken:'another-token'});assert.equal(b.status,200);assert.equal((await b.json()).reference,accepted.reference);
  const c=await submit({...base,turnstileToken:'reject-token'},crypto.randomUUID());assert.equal(c.status,403);
  assert.equal(captchaCalls,2);
  for(const [table,count] of [['leads',2],['contacts',2],['integration_outbox',10],['lead_audit',2],['lead_consent',2]])assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM '+table).first('n'),count);
  const d=await submit({...base,turnstileToken:'new-after-migration'},crypto.randomUUID());assert.equal(d.status,201);assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM integration_outbox').first('n'),15);
  const event='https://api.calendly.com/scheduled_events/synthetic_event_001',invitee=event+'/invitees/synthetic_invitee_001',owner='https://api.calendly.com/users/synthetic_owner_001',eventType='https://api.calendly.com/event_types/synthetic_consult_001';
  const calendarBody=JSON.stringify({event:'invitee.created',created_at:new Date().toISOString(),created_by:owner,payload:{uri:invitee,event,email:'event@example.invalid',status:'active',old_invitee:null,new_invitee:null,rescheduled:false,scheduled_event:{uri:event,event_type:eventType,event_memberships:[{user:owner}],start_time:'2027-01-03T09:00:00.000Z',end_time:'2027-01-03T09:30:00.000Z'}}});
  const timestamp=Math.floor(Date.now()/1000),signature=createHmac('sha256','synthetic-calendly-signing-key-12345678').update(timestamp+'.'+calendarBody).digest('hex');
  const dispatchCalendar=()=>mf.dispatchFetch('https://api.digiriseindia.tech/api/v1/calendar/webhook',{method:'POST',headers:{'Content-Type':'application/json','Calendly-Webhook-Signature':'t='+timestamp+',v1='+signature},body:calendarBody});
  assert.equal((await dispatchCalendar()).status,200);assert.equal((await dispatchCalendar()).status,200);
  assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM calendar_webhook_events').first('n'),1);assert.equal(await db.prepare('SELECT status FROM calendar_bookings').first('status'),'confirmed');
  const n=new Date().toISOString();
  const tally={eventId:'synthetic_tally_event_001',eventType:'FORM_RESPONSE',createdAt:n,data:{formId:'synthetic_form_001',submissionId:'synthetic_submission_001',createdAt:n,fields:[{key:'question_nameField',type:'INPUT_TEXT',value:'Synthetic'},{key:'question_emailField',type:'INPUT_EMAIL',value:'feedback@example.invalid'},{key:'question_messageField',type:'TEXTAREA',value:'Synthetic feedback only'},{key:'question_noticeField',type:'CHECKBOXES',value:['synthetic_notice_001']}]}};
  const tallyBody=JSON.stringify(tally),tallySignature=createHmac('sha256','synthetic-tally-signing-key-only-12345678').update(tallyBody).digest('base64');
  const dispatchTally=()=>mf.dispatchFetch('https://api.digiriseindia.tech/api/v1/tally/webhook',{method:'POST',headers:{'Content-Type':'application/json','Tally-Signature':tallySignature},body:tallyBody});
  assert.equal((await dispatchTally()).status,200);assert.equal((await dispatchTally()).status,200);
  assert.equal(await db.prepare("SELECT COUNT(*) n FROM leads WHERE intake_source='tally'").first('n'),1);assert.equal(await db.prepare('SELECT COUNT(*) n FROM integration_outbox').first('n'),20);
  const opted=await submit({...base,email:'opted@example.invalid',marketingConsent:true,turnstileToken:'opt-in-synthetic-token'},crypto.randomUUID());
  assert.equal(opted.status,201);
  const optedRef=(await opted.json()).reference;
  const tnow=Date.now();await planFollowups(db,tnow,new Date(tnow-60_000).toISOString());
  assert.equal(await db.prepare('SELECT COUNT(*) n FROM followup_jobs').first('n'),3);
  const stopData={eventId:'synthetic_followup_stop_event_001',reference:optedRef,reason:'optout',occurredAt:new Date().toISOString()},stamp=Math.floor(Date.now()/1000),encoded=Buffer.from(JSON.stringify(stopData)).toString('base64url');
  const stopEnvelope=JSON.stringify({version:1,timestamp:stamp,payload:encoded,signature:createHmac('sha256','synthetic-followup-stop-relay-key-12345678').update(stamp+'\n'+encoded).digest('hex')});
  const stopReq=()=>mf.dispatchFetch('https://api.digiriseindia.tech/api/v1/internal/followups/stop',{method:'POST',headers:{'Content-Type':'application/json'},body:stopEnvelope});
  assert.equal((await stopReq()).status,200);assert.equal((await stopReq()).status,200);
  assert.equal(await db.prepare("SELECT COUNT(*) n FROM followup_jobs WHERE status='stopped'").first('n'),3);
  assert.equal(await db.prepare('SELECT COUNT(*) n FROM followup_stop_events').first('n'),1);
  const prior=(await db.prepare('SELECT * FROM leads ORDER BY id').all()).results;
  const privacySql=await readFile(new URL('../migrations/0006_privacy_review.sql',import.meta.url),'utf8');
  await db.batch(privacySql.split(/^-- step \d+\s*$/gm).slice(1).map(stmt=>db.prepare(stmt.trim())));
  assert.deepEqual((await db.prepare('SELECT * FROM leads ORDER BY id').all()).results,prior);
  const privacyId=crypto.randomUUID();
  const review=async(p,key='synthetic-privacy-review-secret-12345678')=>{
    const timestamp=Math.floor(Date.now()/1000),payload=Buffer.from(JSON.stringify(p)).toString('base64url'),signature=createHmac('sha256',key).update('DR-PRIVACY-V1\n'+timestamp+'\n'+payload).digest('hex');
    return mf.dispatchFetch('https://api.digiriseindia.tech/api/v1/internal/privacy/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:1,timestamp,payload,signature})});
  };
  const register={action:'register',requestId:privacyId,reference:optedRef,kind:'erasure',verificationId:'synthetic-verified-owner-001',policyId:'synthetic-policy-001'};
  assert.equal((await review(register,'wrong-secret')).status,401);
  const responses=await Promise.all([review(register),review(register)]);
  assert.deepEqual(responses.map(x=>x.status).sort(),[200,201]);
  assert.equal((await review({...register,kind:'access'})).status,409);
  assert.equal((await review({action:'record',requestId:privacyId,eventId:'synthetic-evidence-event-001',target:'backups',disposition:'lawful_hold',evidenceId:'synthetic-hold-proof-001'})).status,200);
  const reviewStatus=await (await review({action:'status',requestId:privacyId})).json();
  assert.equal(reviewStatus.status,'review_ledger');assert.equal(reviewStatus.targets.length,8);
  assert.equal(reviewStatus.targets.find(x=>x.target==='backups').status,'lawful_hold');
  assert.equal(reviewStatus.targets.find(x=>x.target==='canonical').status,'review_required');
  const suppression={...register,requestId:crypto.randomUUID(),kind:'suppression',reference:accepted.reference};
  assert.equal((await review(suppression)).status,201);assert.equal(await db.prepare('SELECT COUNT(*) n FROM followup_suppressions').first('n'),2);
  assert.deepEqual((await db.prepare('SELECT * FROM leads ORDER BY id').all()).results,prior);
  assert.ok(!JSON.stringify(reviewStatus).includes('opted@example.invalid'));

  // The actual workerd D1 binding is used for the HubSpot admission/lease, with
  // every CRM HTTP operation intercepted locally (no account, token or customer data).
  const eligibleFrom=new Date().toISOString(),hubEmail='hubspot-runtime@example.invalid';
  const hubLead=await submit({...base,email:hubEmail,turnstileToken:'hubspot-fresh-synthetic'},crypto.randomUUID());
  assert.equal(hubLead.status,201);const hubReference=(await hubLead.json()).reference;
  let contactCreated=false,dealCreated=false;const crmCalls=[];
  const miss=()=>Response.json({message:'synthetic absent'},{status:404});
  const hubEnv={DB:db,OUTBOX_ENABLED:'true',HUBSPOT_ENABLED:'true',HUBSPOT_NOTICE_VERIFIED:'true',HUBSPOT_ELIGIBLE_FROM:eligibleFrom,HUBSPOT_DAILY_JOBS:'2',HUBSPOT_ACCESS_TOKEN:'synthetic-runtime-key-only',HUBSPOT_PIPELINE_ID:'synthetic-pipeline',HUBSPOT_NEW_STAGE_ID:'synthetic-new',HUBSPOT_NEW_STAGE_LABEL:'New Website Inquiry',HUBSPOT_LEAD_PROPERTY:'dr_lead_reference'};
  const mockCrm=async(url,init)=>{
    const u=new URL(url),path=u.pathname;assert.equal(u.origin,'https://api.hubapi.com');crmCalls.push({path,method:init.method});
    if(path.includes('/properties/'))return Response.json({name:'dr_lead_reference',fieldType:'text',type:'string',hasUniqueValue:true,archived:false});
    if(path.includes('/pipelines/'))return Response.json({id:'synthetic-pipeline',archived:false,stages:[{id:'synthetic-new',label:'New Website Inquiry',archived:false,metadata:{probability:'0.2',isClosed:'false'}}]});
    if(init.method==='POST'&&path.endsWith('/contacts')){const b=JSON.parse(init.body).properties;assert.equal(b.email,hubEmail);assert.ok(!Object.hasOwn(b,'marketingConsent'));contactCreated=true;return Response.json({id:'42'},{status:201})}
    if(init.method==='POST'&&path.endsWith('/deals')){const b=JSON.parse(init.body);assert.equal(b.properties.dr_lead_reference,hubReference);assert.equal(b.associations[0].to.id,'42');dealCreated=true;return Response.json({id:'91'},{status:201})}
    if(path.includes('/contacts/')){assert.equal(decodeURIComponent(path.split('/').at(-1)),hubEmail);return contactCreated?Response.json({id:'42',archived:false,properties:{email:hubEmail}}):miss()}
    if(path.includes('/deals/')){assert.equal(decodeURIComponent(path.split('/').at(-1)),hubReference);return dealCreated?Response.json({id:'91',archived:false,properties:{dr_lead_reference:hubReference},associations:{contacts:{results:[{id:'42'}]}}}):miss()}
    throw Error('unexpected synthetic CRM request');
  };
  const contactAdapters=createProviderAdapters({...hubEnv,HUBSPOT_MODE:'contact_only',HUBSPOT_NEW_STAGE_ID:'',HUBSPOT_NEW_STAGE_LABEL:''},{fetcher:mockCrm});
  // Older queued/held rows go to manual review; only the fresh accepted lead is projected.
  for(let i=0;i<6;i++)await sweepOutbox(db,contactAdapters,Date.now()+1000);
  const partial=await db.prepare("SELECT status,last_outcome,provider_reference,completed_at,attempt_count FROM integration_outbox WHERE destination='hubspot' AND lead_id=?").bind(hubReference.slice(3)).first();
  assert.deepEqual(partial,{status:'pending',last_outcome:'contact_only',provider_reference:'hubspot:contact:42',completed_at:null,attempt_count:1});
  assert.equal(crmCalls.filter(x=>x.method==='POST').length,1);assert.ok(crmCalls.every(x=>x.path.includes('/contacts')));
  assert.equal(await sweepOutbox(db,contactAdapters,Date.now()+1000),0);
  const adapters=createProviderAdapters(hubEnv,{fetcher:mockCrm});
  // Older queued rows (including privacy reviews) remain historical, not sent.
  for(let i=0;i<6;i++)await sweepOutbox(db,adapters,Date.now()+1000);
  const hubResult=await db.prepare("SELECT status,provider_reference FROM integration_outbox WHERE destination='hubspot' AND lead_id=?").bind(hubReference.slice(3)).first();
  assert.deepEqual(hubResult,{status:'done',provider_reference:'hubspot:deal:91'});assert.equal(crmCalls.filter(x=>x.method==='POST').length,2);
  assert.equal(await db.prepare("SELECT COUNT(*) n FROM integration_outbox WHERE destination='hubspot' AND status='dead' AND last_outcome='manual_review'").first('n'),4);
  assert.equal(await sweepOutbox(db,adapters,Date.now()+1000),0);
  assert.equal((await mf.dispatchFetch('https://api.digiriseindia.tech/api/v1/health')).status,200);

});

test('private owner QA on actual local Workerd/D1 is one-shot and never activates ordinary destinations',async(t)=>{
  const {outputFiles}=await build({entryPoints:['src/index.mjs'],bundle:true,platform:'browser',format:'esm',write:false});
  const now=Date.now(),origin='http://127.0.0.1:8765',owner='qa-owner@example.invalid',secret='synthetic-runtime-qa-secret-only-00000000000000000001';
  const calls=[];let created=false;
  const bindings={INTAKE_ENABLED:'false',OUTBOX_ENABLED:'false',HUBSPOT_ENABLED:'false',ALLOWED_ORIGINS:'',TURNSTILE_SECRET:'synthetic-only',INTAKE_HMAC_KEY:'synthetic-runtime-key-only-32-bytes-000',QA_OWNER_ENABLED:'true',QA_OWNER_SECRET:secret,QA_OWNER_EMAIL:owner,QA_OWNER_ORIGIN:origin,QA_OWNER_HOST:'digirise-intake-candidate.qa-example.workers.dev',QA_OWNER_START:new Date(now-1000).toISOString(),QA_OWNER_END:new Date(now+300000).toISOString(),HUBSPOT_ACCESS_TOKEN:'synthetic-hubspot-token-only'};
  const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:outputFiles[0].text,compatibilityDate:'2026-12-17',d1Databases:{DB:'gateway-qa-runtime-test'},bindings,outboundService:async(request)=>{
    const url=new URL(request.url);calls.push({path:url.pathname,origin:url.origin,method:request.method});
    if(url.origin==='https://challenges.cloudflare.com')return Response.json({success:true,hostname:'127.0.0.1',action:'lead_intake',challenge_ts:new Date().toISOString()});
    assert.equal(url.origin,'https://api.hubapi.com');assert.ok(url.pathname.startsWith('/crm/v3/objects/contacts'));
    if(request.method==='POST'){const properties=(await request.json()).properties;assert.equal(properties.email,owner);created=true;return Response.json({id:'7'},{status:201})}
    return created?Response.json({id:'7',archived:false,properties:{email:owner}}):Response.json({message:'no contact'},{status:404});
  }}));
  t.after(()=>mf.dispose());const db=await mf.getD1Database('DB');
  const migrations=['0001_intake.sql','0002_provider_attempt.sql','0003_portal_projection.sql','0004_signed_webhooks.sql','0005_followup_queue.sql','0006_privacy_review.sql'];
  for(const [i,file] of migrations.entries()){const sql=await readFile(new URL('../migrations/'+file,import.meta.url),'utf8');const statements=i===0?sql.replace(/^--.*$/gm,'').trim().split(/(?<=;)\s*\n(?=(?:CREATE|PRAGMA)\s)/):i===1?sql.replace(/^--.*$/gm,'').trim().split(/(?<=;)\s*\n(?=(?:ALTER|CREATE)\s)/):sql.split(/^-- step \d+\s*$/gm).slice(1);await db.batch(statements.filter(Boolean).map(stmt=>db.prepare(stmt.trim())));}
  const submitted=(auth=secret,extra={})=>mf.dispatchFetch('https://digirise-intake-candidate.qa-example.workers.dev/api/internal/qa/website-inquiry',{method:'POST',headers:{Origin:origin,'CF-Connecting-IP':'192.0.2.55','Content-Type':'application/json',Authorization:'Bearer '+auth},body:JSON.stringify({turnstileToken:'synthetic-runtime-qa',consent:true,...extra})});
  assert.equal((await submitted('x'.repeat(43))).status,404);assert.equal((await submitted(secret,{email:'other@example.invalid'})).status,400);assert.equal(calls.length,0);
  const response=await submitted();assert.equal(response.status,201,await response.clone().text());const receipt=await response.json();assert.equal(receipt.crm,'contact_verified');
  const repeated=await submitted();assert.equal(repeated.status,200);assert.deepEqual(await repeated.json(),receipt);
  assert.equal(calls.filter(x=>x.origin==='https://challenges.cloudflare.com').length,1);assert.equal(calls.filter(x=>x.origin==='https://api.hubapi.com'&&x.method==='POST').length,1);
  assert.equal(await db.prepare('SELECT COUNT(*) n FROM leads').first('n'),1);assert.equal(await db.prepare("SELECT COUNT(*) n FROM integration_outbox WHERE status='dead'").first('n'),5);
  const partial=await db.prepare("SELECT status,last_outcome,provider_reference,completed_at FROM integration_outbox WHERE destination='hubspot'").first();assert.deepEqual(partial,{status:'dead',last_outcome:'contact_only',provider_reference:'hubspot:contact:7',completed_at:null});
  assert.equal(await sweepOutbox(db,{hubspot:async()=>{throw Error('must not lease QA')},sheets:async()=>{throw Error('must not lease QA')}},Date.now()),0);
  assert.equal((await mf.dispatchFetch('https://private-qa.example.invalid/api/v1/health')).status,503);
  const normal=await mf.dispatchFetch('https://private-qa.example.invalid/api/v1/leads',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'});assert.equal(normal.status,403);
});
