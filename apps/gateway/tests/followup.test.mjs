import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHmac,createHash} from 'node:crypto';
import {handle} from '../src/index.mjs';
import {planFollowups,leaseFollowup,stopFollowup,fenceFollowup,settleFollowup,expireFollowups,dispatchOneFollowup,createFollowupProvider} from '../src/followup.mjs';
import {INTERNAL_STOP_PATH,BREVO_STOP_PATH,BREVO_REPLY_PATH} from '../src/followup-stop.mjs';
import {keyedHash} from '../src/store.mjs';
const DAY=86400000;
const now=Date.now();
const cutoff=new Date(now-2*DAY).toISOString();
const key='synthetic-intake-hmac-key-only-0123456789';
const stopSecret='synthetic-stop-relay-key-only-0123456789';
const stopToken='synthetic-brevo-stop-bearer-0123456789';
const replyToken='synthetic-brevo-reply-bearer-0123456789';
const replyTo='reply@example.invalid';
const providerRef='brevo:sha256:'+'a'.repeat(64);
const origin='https://api.example.invalid';
function createFixture(){
  const sqlite=new DatabaseSync(':memory:');for(const name of ['0001_intake.sql','0002_provider_attempt.sql','0003_portal_projection.sql','0004_signed_webhooks.sql','0005_followup_queue.sql','0006_privacy_review.sql'])sqlite.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
  const DB={
    prepare(sql){
      const build=args=>{
        const stmt=sqlite.prepare(sql);
        const exec=()=>/^\s*SELECT\b/i.test(sql)||/\bRETURNING\b/i.test(sql)?{success:true,results:stmt.all(...args),meta:{changes:0}}:{success:true,results:[],meta:{changes:Number(stmt.run(...args).changes)}};
        return {bind:(...x)=>build(x),exec,first:async()=>stmt.get(...args)??null,run:async()=>exec(),all:async()=>({results:stmt.all(...args)})}
      };return build([])
    },
    async batch(stmts){sqlite.exec('BEGIN');try{const result=stmts.map(x=>x.exec());sqlite.exec('COMMIT');return result}catch(e){sqlite.exec('ROLLBACK');throw e}}
  };
  const env={DB,INTAKE_HMAC_KEY:key,FOLLOWUP_STOP_RELAY_ENABLED:'true',DR_FOLLOWUP_STOP_RELAY_SECRET:stopSecret,BREVO_STOP_WEBHOOK_ENABLED:'true',BREVO_STOP_WEBHOOK_TOKEN:stopToken,BREVO_STOP_WEBHOOK_ID:'456',BREVO_REPLY_WEBHOOK_ENABLED:'true',BREVO_REPLY_WEBHOOK_TOKEN:replyToken,BREVO_FOLLOWUP_REPLY_TO:replyTo};
  const count=table=>sqlite.prepare('SELECT COUNT(*) AS n FROM '+table).get().n;
  async function addLead({email='known@example.invalid',id=crypto.randomUUID(),contactId=crypto.randomUUID(),marketing=true,kind='project',ts=now, status='new',acknowledged=true}={}){
    const normalized=email.toLowerCase(),emailKey=await keyedHash(key,'email',normalized),createdAt=new Date(ts).toISOString();
    const existing=sqlite.prepare('SELECT id FROM contacts WHERE email_key=?').get(emailKey);
    const contact=existing?.id||contactId;
    if(!existing)sqlite.prepare('INSERT INTO contacts VALUES(?,?,?,?,?)').run(contact,emailKey,normalized,'Synthetic',createdAt);
    sqlite.prepare('INSERT INTO leads(id,public_reference,contact_id,kind,request_key,request_fingerprint,turnstile_key,payload_json,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id,'DR-'+id,contact,kind,'req-'+id,'fp-'+id,'token-'+id,JSON.stringify({kind,name:'Synthetic',email:normalized,marketingConsent:marketing,noticeVersion:'DR-LEADS-001'}),status,createdAt);
    if(acknowledged)sqlite.prepare("UPDATE integration_outbox SET status='done',completed_at=?,provider_reference=? WHERE lead_id=? AND destination='customer_ack'").run(ts,providerRef,id);
    return {id,reference:'DR-'+id,contactId:contact,email:normalized};
  }
  const relay=(p,{token=stopSecret,time=Math.floor(Date.now()/1000),extra={}}={})=>{
    const payload=Buffer.from(JSON.stringify(p)).toString('base64url');const signature=createHmac('sha256',token).update(time+'\n'+payload).digest('hex');
    return handle(new Request(origin+INTERNAL_STOP_PATH,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:1,timestamp:time,payload,signature})}),{...env,...extra},{logger:{warn(){}}})
  };
  const provider=(path,p,token)=>handle(new Request(origin+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(p)}),env,{logger:{warn(){}}});
  return {sqlite,DB,env,count,addLead,relay,provider};
}
const enroll=f=>planFollowups(f.DB,now,cutoff);
const jobStates=(f,lead)=>f.sqlite.prepare('SELECT status FROM followup_jobs WHERE lead_id=? ORDER BY step').all(lead.id).map(x=>x.status);
const stopData=(lead,reason='optout',eventId='synthetic-event-'+crypto.randomUUID())=>({eventId,reference:lead.reference,reason,occurredAt:new Date().toISOString()});
test('planning only recent latest affirmative known-lead consent; exactly one 24h/3d/7d sequence per contact; no anonymous cart or historic backfill',async()=>{
  const f=createFixture(),known=await f.addLead({kind:'cart',ts:now-5000});await f.addLead({email:'no-optin@example.invalid',marketing:false});await f.addLead({email:'old@example.invalid',ts:now-3*DAY});await f.addLead({email:'feedback@example.invalid',kind:'feedback'});await f.addLead({email:'closed@example.invalid',status:'closed'});await f.addLead({email:'latest@example.invalid',ts:now-1000});await f.addLead({email:'latest@example.invalid',ts:now,marketing:false});
  assert.equal(await planFollowups(f.DB,now,'not-a-valid-cutoff'),0);
  assert.equal(await planFollowups(f.DB,now,new Date(now).toISOString()),0);
  const results=await Promise.all([enroll(f),enroll(f)]);
  assert.equal(results.reduce((a,b)=>a+b,0),1);
  assert.equal(f.count('followup_enrollments'),1);assert.equal(f.count('followup_jobs'),3);
  const due=f.sqlite.prepare('SELECT step,due_at,expires_at FROM followup_jobs ORDER BY step').all();
  const anchor=Math.floor((now-5000)/1000)*1000;
  assert.deepEqual(due.map(x=>x.due_at-anchor),[DAY,3*DAY,7*DAY]);assert.ok(due.every(x=>x.expires_at-x.due_at===DAY));
  assert.equal(f.sqlite.prepare('SELECT contact_id FROM followup_enrollments').get().contact_id,known.contactId);
  await f.addLead({email:known.email,ts:now+1});assert.equal(await planFollowups(f.DB,now+1000,cutoff),0);
});
test('cannot opt in via direct enrollment or mutable consent projection absent original explicit choice',async()=>{
  const f=createFixture(),lead=await f.addLead({marketing:false});
  f.sqlite.prepare('UPDATE lead_consent SET marketing=1 WHERE lead_id=?').run(lead.id);
  assert.equal(await enroll(f),0);
  assert.throws(()=>f.sqlite.prepare('INSERT INTO followup_enrollments(contact_id,lead_id,consent_at,notice_version,created_at) SELECT contact_id,id,created_at,?,? FROM leads WHERE id=?').run('DR-LEADS-001',now,lead.id));
  assert.equal(f.count('followup_jobs'),0);
});
test('lease concurrency fences one due job and prevents skipped steps; only acknowledged previous step advances',async()=>{
  const f=createFixture(),lead=await f.addLead({ts:now-1000});await enroll(f);
  assert.equal(await leaseFollowup(f.DB,now),null);
  const due=now+DAY,leases=await Promise.all([leaseFollowup(f.DB,due),leaseFollowup(f.DB,due)]);
  const leased=leases.find(Boolean);assert.equal(leases.filter(Boolean).length,1);assert.equal(leased.step,1);
  assert.equal(await leaseFollowup(f.DB,now+3*DAY),null); // expired first may be reclaimed only if still within its own window
  await settleFollowup(f.DB,leased,{ok:true,reference:providerRef},due+10);
  const second=await leaseFollowup(f.DB,now+3*DAY);assert.equal(second.step,2);
  assert.deepEqual(jobStates(f,lead),['done','leased','pending']);
});
test('each verified stop reason cancels pending and leased immediately; dedupe and no future auto-enrollment',async()=>{
  for(const reason of ['reply','optout','rejected','converted','closed']){
    const f=createFixture(),lead=await f.addLead();await enroll(f);await leaseFollowup(f.DB,now+DAY);
    const event=stopData(lead,reason);
    assert.equal((await f.relay(event)).status,200);assert.equal((await f.relay(event)).status,200);
    assert.equal(f.count('followup_stop_events'),1);assert.equal(f.count('followup_suppressions'),1);
    assert.deepEqual(jobStates(f,lead),['stopped','stopped','stopped']);assert.equal(await leaseFollowup(f.DB,now+3*DAY),null);
    await f.addLead({email:lead.email,ts:now+1});assert.equal(await planFollowups(f.DB,now+1000,cutoff),0);
  }
});
test('relay refuses forged/stale signatures, conflicting event ids and unknown lead; disabled routes fail closed',async()=>{
  const f=createFixture(),lead=await f.addLead();await enroll(f);
  const p=stopData(lead);
  assert.equal((await f.relay(p,{token:'x'.repeat(32)})).status,401);assert.equal((await f.relay(p,{time:Math.floor(Date.now()/1000)-301})).status,401);
  assert.equal((await f.relay(p,{extra:{FOLLOWUP_STOP_RELAY_ENABLED:'false'}})).status,503);
  assert.equal((await f.relay({...p,reference:'DR-'+crypto.randomUUID()})).status,404);
  assert.equal(f.count('followup_suppressions'),0);assert.equal((await f.relay(p)).status,200);
  assert.equal((await f.relay({...p,reason:'reply'})).status,409);
});
test('atomic stop/enrollment race cannot leave pending jobs; local close, rejection, consent revocation and nonrenewal stop',async()=>{
  for(const operation of ['closed','cancelled','consent','nonrenewal']){
    const f=createFixture(),lead=await f.addLead();await enroll(f);
    if(operation==='consent')f.sqlite.prepare('UPDATE lead_consent SET marketing=0 WHERE lead_id=?').run(lead.id);
    else if(operation==='nonrenewal')await f.addLead({email:lead.email,marketing:false,ts:now+1});
    else f.sqlite.prepare('UPDATE leads SET status=? WHERE id=?').run(operation,lead.id);
    assert.deepEqual(jobStates(f,lead),['stopped','stopped','stopped']);assert.equal(f.count('followup_suppressions'),1);
  }
  const f=createFixture(),lead=await f.addLead();
  const p={eventKey:'race',contactId:lead.contactId,reason:'reply',source:'internal',occurredAt:new Date(now).toISOString(),registeredAt:new Date(now).toISOString(),fingerprint:'synthetic'};
  await Promise.all([stopFollowup(f.DB,p),enroll(f)]);assert.equal(f.sqlite.prepare("SELECT COUNT(*) n FROM followup_jobs WHERE status IN ('pending','leased')").get().n,0);
});
test('follow-up fence rechecks stop/consent before provider transport, preserves in-flight acknowledgement after stopping',async()=>{
  const f=createFixture(),lead=await f.addLead();await enroll(f);const due=now+DAY;
  await dispatchOneFollowup(f.DB,async job=>{
    assert.equal(await fenceFollowup(f.DB,job,{synthetic:true},key,due),due);
    await stopFollowup(f.DB,{eventKey:'race-fenced',contactId:lead.contactId,reason:'reply',source:'internal',occurredAt:new Date(due).toISOString(),registeredAt:new Date(due).toISOString(),fingerprint:'fenced'});
    assert.equal(await fenceFollowup(f.DB,job,{synthetic:true},key,due),undefined);
    // Synthesize provider receipt for a request already in flight, never a real send.
    return {ok:true,reference:providerRef};
  },{clock:()=>due});
  const row=f.sqlite.prepare('SELECT status,provider_reference,last_outcome FROM followup_jobs WHERE lead_id=? AND step=1').get(lead.id);
  assert.equal(row.status,'stopped');assert.equal(row.provider_reference,providerRef);assert.equal(row.last_outcome,'accepted_after_stop');
  assert.deepEqual(jobStates(f,lead),['stopped','stopped','stopped']);
});
test('expired earlier step dead-letters rather than catch-up outreach, blocked provider does not alter sequence',async()=>{
  const f=createFixture(),lead=await f.addLead();await enroll(f);
  assert.equal(await dispatchOneFollowup(f.DB,null,{clock:()=>now+DAY}),0);
  await expireFollowups(f.DB,now+2*DAY+1000);
  assert.deepEqual(jobStates(f,lead),['dead','pending','pending']);
  assert.equal(await leaseFollowup(f.DB,now+3*DAY),null);
});
test('verified Brevo stop callback requires bearer/account webhook id and known contact; unknown addresses create no records',async()=>{
  const f=createFixture(),lead=await f.addLead();await enroll(f);
  const p={event:'unsubscribed',email:lead.email,id:456,ts_event:Math.floor(now/1000),'message-id':'synthetic@provider.invalid',subject:'private subject'};
  assert.equal((await f.provider(BREVO_STOP_PATH,p,'wrong-token')).status,401);
  assert.equal((await f.provider(BREVO_STOP_PATH,{...p,id:999},stopToken)).status,400);
  assert.equal((await f.provider(BREVO_STOP_PATH,{...p,email:'unrelated@example.invalid'},stopToken)).status,200);
  assert.equal(f.count('followup_stop_events'),0);
  assert.equal((await f.provider(BREVO_STOP_PATH,p,stopToken)).status,200);assert.equal((await f.provider(BREVO_STOP_PATH,p,stopToken)).status,200);
  assert.equal(f.count('followup_stop_events'),1);assert.deepEqual(jobStates(f,lead),['stopped','stopped','stopped']);
  assert.equal(JSON.stringify(f.sqlite.prepare('SELECT * FROM followup_stop_events').all()).includes('private subject'),false);
});
test('verified reply requires authenticated mailbox and known outbound message + sender correlation; no raw body retained',async()=>{
  const f=createFixture(),lead=await f.addLead();await enroll(f);
  const outbound='<original@provider.invalid>',ref='brevo:sha256:'+createHash('sha256').update(outbound).digest('hex');
  f.sqlite.prepare("UPDATE integration_outbox SET status='done',completed_at=?,provider_reference=? WHERE lead_id=? AND destination='customer_ack'").run(now,ref,lead.id);
  const payload={items:[{MessageId:'<reply@example.invalid>',InReplyTo:outbound,From:{Address:lead.email},Recipients:[replyTo],RawHtmlBody:'private reply content',Attachments:[{DownloadToken:'never stored'}]}]};
  assert.equal((await f.provider(BREVO_REPLY_PATH,payload,stopToken)).status,401);
  const wrong=structuredClone(payload);wrong.items[0].Recipients=['other@example.invalid'];assert.equal((await f.provider(BREVO_REPLY_PATH,wrong,replyToken)).status,403);
  const unrelated=structuredClone(payload);unrelated.items[0].InReplyTo='<not-ours@provider.invalid>';assert.equal((await f.provider(BREVO_REPLY_PATH,unrelated,replyToken)).status,200);assert.equal(f.count('followup_stop_events'),0);
  assert.equal((await f.provider(BREVO_REPLY_PATH,payload,replyToken)).status,200);assert.equal((await f.provider(BREVO_REPLY_PATH,payload,replyToken)).status,200);
  assert.equal(f.count('followup_stop_events'),1);assert.deepEqual(jobStates(f,lead),['stopped','stopped','stopped']);
  const stored=JSON.stringify(f.sqlite.prepare('SELECT * FROM followup_stop_events').all());assert.ok(!stored.includes('private reply content')&&!stored.includes('never stored'));
});
test('future verified provider adapter uses existing Brevo request/fence and mocked transport only; no factory without verification',async()=>{
  const f=createFixture(),lead=await f.addLead();await enroll(f);const due=now+DAY;
  assert.equal(createFollowupProvider(f.env),null);
  const env={...f.env,FOLLOWUP_EGRESS_ENABLED:'true',FOLLOWUP_STOP_FEED_VERIFIED:'true',FOLLOWUP_TEMPLATE_VERIFIED:'true',BREVO_ENABLED:'true',OUTBOX_ENABLED:'true',BREVO_API_KEY:'synthetic-brevo-api-key',BREVO_DAILY_ATTEMPTS:'10',BREVO_FOLLOWUP_TEMPLATE_ID:'123'};
  let sent=0;
  const adapter=createFollowupProvider(env,{clock:()=>due,fetcher:async(url,init)=>{
    sent++;assert.equal(url,'https://api.brevo.com/v3/smtp/email');const body=JSON.parse(init.body);assert.equal(body.templateId,123);assert.equal(body.replyTo.email,replyTo);assert.equal(body.params.step,1);assert.equal(body.to[0].email,lead.email);assert.equal(body.params.reference,lead.reference);
    return Response.json({messageId:'<synthetic-ack@provider.invalid>'},{status:201})
  }});
  assert.equal(await dispatchOneFollowup(f.DB,adapter,{clock:()=>due}),1);assert.equal(sent,1);assert.deepEqual(jobStates(f,lead),['done','pending','pending']);
  assert.equal(await dispatchOneFollowup(f.DB,adapter,{clock:()=>due}),0);assert.equal(sent,1);
});

test('initial transactional acknowledgement must be observed before a known opt-in follow-up is dispatchable',async()=>{
  const f=createFixture(),lead=await f.addLead({acknowledged:false});await enroll(f);
  assert.equal(await leaseFollowup(f.DB,now+DAY),null);assert.deepEqual(jobStates(f,lead),['pending','pending','pending']);
  f.sqlite.prepare("UPDATE integration_outbox SET status='done',completed_at=?,provider_reference=? WHERE lead_id=? AND destination='customer_ack'").run(now,providerRef,lead.id);
  assert.equal((await leaseFollowup(f.DB,now+DAY)).step,1);
});

test('privacy review signed ledger preserves existing rows, limits disclosure and requires owner evidence',async()=>{
  const f=createFixture(),lead=await f.addLead();await enroll(f);const prior=f.sqlite.prepare('SELECT * FROM leads').all(),id=crypto.randomUUID();
  const privacySecret='synthetic-privacy-owner-secret-0123456789';
  const send=(p,{key=privacySecret,stamp=Math.floor(Date.now()/1000),enabled='true'}={})=>{
    const payload=Buffer.from(JSON.stringify(p)).toString('base64url'),signature=createHmac('sha256',key).update('DR-PRIVACY-V1\n'+stamp+'\n'+payload).digest('hex');
    return handle(new Request(origin+'/api/v1/internal/privacy/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:1,timestamp:stamp,payload,signature})}),{...f.env,PRIVACY_REVIEW_ENABLED:enabled,DR_PRIVACY_REVIEW_SECRET:privacySecret},{logger:{warn(){}}});
  };
  const create={action:'register',requestId:id,reference:lead.reference,kind:'suppression',verificationId:'synthetic-owner-verified-001',policyId:'synthetic-policy-approved-001'};
  assert.equal((await send(create,{enabled:'false'})).status,503);
  assert.equal((await send(create,{key:'different-secret'})).status,401);
  assert.equal((await send(create,{stamp:Math.floor(Date.now()/1000)-301})).status,401);
  assert.equal((await send({...create,email:lead.email})).status,400);
  assert.deepEqual((await Promise.all([send(create),send(create)])).map(x=>x.status).sort(),[200,201]);
  assert.equal((await send({...create,kind:'erasure'})).status,409);
  assert.equal(f.count('privacy_requests'),1);assert.equal(f.count('privacy_review_targets'),8);assert.equal(f.count('followup_suppressions'),1);
  assert.deepEqual(jobStates(f,lead),['stopped','stopped','stopped']);
  const event={action:'record',requestId:id,eventId:'synthetic-review-event-001',target:'hubspot',disposition:'lawful_hold',evidenceId:'synthetic-manual-hold-001'};
  assert.equal((await send(event)).status,200);assert.equal((await send(event)).status,200);assert.equal((await send({...event,disposition:'owner_attested'})).status,409);
  assert.equal((await send({...event,eventId:'synthetic-review-event-002',disposition:'owner_attested'})).status,200);
  const result=await (await send({action:'status',requestId:id})).json();
  assert.equal(result.targets.find(x=>x.target==='hubspot').status,'lawful_hold');
  assert.equal(result.targets.find(x=>x.target==='canonical').status,'review_required');
  assert.ok(!JSON.stringify(result).includes(lead.email));assert.ok(!JSON.stringify(result).includes(create.verificationId));
  assert.deepEqual(f.sqlite.prepare('SELECT * FROM leads').all(),prior);
  assert.equal(f.count('integration_outbox'),5);
});
