import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {hubspotAdapter,sheetsAdapter,brevoAdapter,portalAdapter,createProviderAdapters} from '../src/providers.mjs';

const uid='c45a2cc8-44ce-4c1c-bef8-487805abc002';
const reference='DR-'+uid;
const contactId='c45a2cc8-44ce-4c1c-bef8-487805abc003';
const base={reference,contactId,data:{kind:'project',name:'Synthetic Only',email:'synthetic@example.invalid',phone:'+1 5555555',company:'DO NOT PROJECT',website:'https://example.invalid',message:'PRIVATE REQUIREMENTS',budget:'₹ 12,345 approximation',wings:['Digital'],marketingConsent:false,noticeVersion:'DR-LEADS-001'},estimate:null,status:'new',createdAt:'2026-12-31T00:00:00.000Z',leaseToken:'synthetic-lease'};
const job=destination=>({...base,jobId:uid+':1:'+destination});
const cfg={token:'fake-secret-provider-token',pipeline:'pipeline',stage:'new',stageLabel:'New Website Inquiry',leadProperty:'dr_lead_reference'};
const hub=(config,{fetcher,permit=async()=>true})=>hubspotAdapter(config,{fetcher,permit});
const pipeline=(overrides={})=>Response.json({id:cfg.pipeline,archived:false,stages:[{id:cfg.stage,label:cfg.stageLabel,archived:false,metadata:{probability:'0.2',isClosed:'false'},...overrides}]});
const schema=()=>Response.json({name:cfg.leadProperty,hasUniqueValue:true,type:'string',fieldType:'text',archived:false});
const missing=()=>Response.json({message:'synthetic not found'},{status:404});
function contact(){return Response.json({id:'42',archived:false,properties:{email:base.data.email}})}
function deal(){return Response.json({id:'91',archived:false,properties:{[cfg.leadProperty]:reference,dealstage:'later'},associations:{contacts:{results:[{id:'42'}]}}})}
function headers(init){return new Headers(init.headers)}

test('HubSpot creates contact and unique deal, re-reads identity and association, and never overwrites advanced stage on retry',async()=>{
  const calls=[];let contactCreated=false,dealCreated=false;
  const fetcher=async(url,init)=>{
    const u=new URL(url);assert.equal(u.origin,'https://api.hubapi.com');assert.equal(init.redirect,'manual');assert.equal(headers(init).get('Authorization'),'Bearer '+cfg.token);
    const body=init.body?JSON.parse(init.body):null;calls.push({path:u.pathname,method:init.method,body});
    if(u.pathname.startsWith('/crm/v3/properties/deals/')) return schema();
    if(u.pathname.startsWith('/crm/v3/pipelines/deals/'))return pipeline();
    if(u.pathname==='/crm/v3/objects/contacts'&&init.method==='POST'){assert.equal(body.properties.email,base.data.email);assert.ok(!('message' in body.properties));contactCreated=true;return Response.json({id:'42'},{status:201})}
    if(u.pathname.startsWith('/crm/v3/objects/contacts/'))return contactCreated?contact():missing();
    if(u.pathname==='/crm/v3/objects/deals'&&init.method==='POST'){assert.equal(body.properties.dr_lead_reference,reference);assert.equal(body.properties.dealstage,'new');assert.equal(body.associations[0].to.id,'42');assert.equal(body.associations[0].types[0].associationTypeId,3);assert.ok(!('amount' in body.properties));dealCreated=true;return Response.json({id:'91'},{status:201})}
    if(u.pathname.startsWith('/crm/v3/objects/deals/'))return dealCreated?deal():missing();
    throw Error('unexpected outbound');
  };
  const adapter=hub(cfg,{fetcher});
  assert.deepEqual(await adapter(job('hubspot')),{ok:true,reference:'hubspot:deal:91'});
  assert.deepEqual(await adapter(job('hubspot')),{ok:true,reference:'hubspot:deal:91'});
  assert.equal(calls.filter(x=>x.method==='POST').length,2);assert.equal(calls.some(x=>x.method==='PATCH'),false);
});
test('HubSpot fails closed without verified unique property, treats mismatched association as manual review and handles 429',async()=>{
  let calls=0;
  const a=hub(cfg,{fetcher:async()=>{calls++;return Response.json({name:cfg.leadProperty,type:'string',hasUniqueValue:false})}});
  assert.deepEqual(await a(job('hubspot')),{ok:false,code:'permanent'});assert.equal(calls,1);
  const b=hub(cfg,{fetcher:async(url)=>url.includes('/properties/')?schema():url.includes('/contacts/')?contact():Response.json({id:'91',archived:false,properties:{dr_lead_reference:reference},associations:{contacts:{results:[{id:'OTHER'}]}}})});
  assert.deepEqual(await b(job('hubspot')),{ok:false,code:'manual_review'});
  const c=hub(cfg,{fetcher:async()=>Response.json({error:'quota'},{status:429,headers:{'Retry-After':'120'}})});
  assert.deepEqual(await c(job('hubspot')),{ok:false,code:'quota',retryAfterMs:120000});
});
test('HubSpot conflict re-reads provider existing record rather than retrying create blindly',async()=>{
  let inserted=false,posted=0;
  const a=hub(cfg,{fetcher:async(url,init)=>{
    if(url.includes('/properties/'))return schema();
    if(url.includes('/pipelines/'))return pipeline();
    if(url.includes('/contacts/'))return contact();
    if(init.method==='POST'){posted++;inserted=true;return Response.json({error:'conflict'},{status:409})}
    return inserted?deal():missing();
  }});
  assert.deepEqual(await a(job('hubspot')),{ok:true,reference:'hubspot:deal:91'});assert.equal(posted,1);
});
test('existing unique deal with missing contact holds without creating or updating any CRM record',async()=>{
  const calls=[];
  const a=hub(cfg,{fetcher:async(url,init)=>{calls.push({url,method:init.method});if(url.includes('/properties/'))return schema();if(url.includes('/deals/'))return deal();if(url.includes('/contacts/'))return missing();throw Error('unexpected');}});
  assert.deepEqual(await a(job('hubspot')),{ok:false,code:'manual_review'});
  assert.deepEqual(calls.map(x=>x.method),['GET','GET','GET']);
  assert.ok(calls[1].url.includes('/deals/'));
});
test('new writes require currently matching exact open pipeline stage and unique text property',async()=>{
  for(const stage of [{archived:true},{label:'Appointment scheduled'},{metadata:{probability:'1.0',isClosed:'true'}},{metadata:{probability:'0'}},{metadata:{probability:'0.2',isClosed:'true'}}]){
    const paths=[];const a=hub(cfg,{fetcher:async(url,init)=>{paths.push(url);assert.equal(init.method,'GET');if(url.includes('/properties/'))return schema();if(url.includes('/pipelines/'))return pipeline(stage);if(url.includes('/deals/'))return missing();throw Error('unexpected');}});
    assert.deepEqual(await a(job('hubspot')),{ok:false,code:'manual_review'});assert.equal(paths.length,3);
    assert.equal(paths.some(x=>x.includes('/contacts/')),false);
  }
  const a=hub(cfg,{fetcher:async()=>Response.json({name:cfg.leadProperty,type:'string',hasUniqueValue:true,fieldType:'textarea',archived:false})});
  assert.deepEqual(await a(job('hubspot')),{ok:false,code:'permanent'});
});
function hubspotFixture(){
  const sql=new DatabaseSync(':memory:');for(const name of ['0001_intake.sql','0002_provider_attempt.sql','0003_portal_projection.sql','0004_signed_webhooks.sql','0005_followup_queue.sql','0006_privacy_review.sql'])sql.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
  sql.prepare('INSERT INTO contacts VALUES (?,?,?,?,?)').run(contactId,'synthetic-email-hash',base.data.email,base.data.name,base.createdAt);
  sql.prepare('INSERT INTO leads (id,public_reference,contact_id,kind,request_key,request_fingerprint,turnstile_key,payload_json,created_at) VALUES (?,?,?,?,?,?,?,?,?)').run(uid,reference,contactId,'project','request','fp','token',JSON.stringify(base.data),base.createdAt);
  const now=Date.parse(base.createdAt)+60_000;
  sql.prepare("UPDATE integration_outbox SET status='leased',lease_token=?,lease_expires_at=? WHERE id=?").run(base.leaseToken,now+120_000,job('hubspot').jobId);
  const DB={prepare(query){const stm=sql.prepare(query);return{bind(...args){return{first:async()=>stm.get(...args)??null}}}}};
  const env={OUTBOX_ENABLED:'true',DB,HUBSPOT_ENABLED:'true',HUBSPOT_NOTICE_VERIFIED:'true',HUBSPOT_ELIGIBLE_FROM:base.createdAt,HUBSPOT_DAILY_JOBS:'2',HUBSPOT_ACCESS_TOKEN:cfg.token,HUBSPOT_PIPELINE_ID:cfg.pipeline,HUBSPOT_NEW_STAGE_ID:cfg.stage,HUBSPOT_NEW_STAGE_LABEL:cfg.stageLabel,HUBSPOT_LEAD_PROPERTY:cfg.leadProperty};
  const review=()=>sql.prepare("INSERT INTO privacy_requests(id,contact_id,lead_id,kind,verification_key,policy_key,fingerprint,created_at) VALUES(?,?,?,?,?,?,?,?)").run('synthetic-request',contactId,uid,'erasure','synthetic-verified','synthetic-policy','synthetic-fp',base.createdAt);
  return {sql,env,clock:()=>now,review};
}
test('HubSpot egress is disabled until approved notice and canonical no-backfill cutoff are configured',()=>{
  const f=hubspotFixture();
  assert.deepEqual(Object.keys(createProviderAdapters(f.env,{clock:f.clock})),['hubspot']);
  for(const changes of [{HUBSPOT_NOTICE_VERIFIED:'false'},{HUBSPOT_ELIGIBLE_FROM:''},{HUBSPOT_ELIGIBLE_FROM:'2026-12-31'},{HUBSPOT_ELIGIBLE_FROM:'2030-01-01T00:00:00.000Z'},{HUBSPOT_NEW_STAGE_LABEL:''},{HUBSPOT_LEAD_PROPERTY:'dr_unapproved'}])assert.deepEqual(createProviderAdapters({...f.env,...changes},{clock:f.clock}),{});
});
test('HubSpot holds historical, unleased, changed consent, closed and privacy-review jobs before provider egress',async()=>{
  const mutations=[(f)=>f.env.HUBSPOT_ELIGIBLE_FROM=new Date(Date.parse(base.createdAt)+1).toISOString(),(f)=>f.sql.prepare("UPDATE integration_outbox SET lease_expires_at=? WHERE id=?").run(f.clock()-1,job('hubspot').jobId),(f)=>f.sql.prepare('UPDATE lead_consent SET marketing=1 WHERE lead_id=?').run(uid),(f)=>f.sql.prepare("UPDATE leads SET status='closed' WHERE id=?").run(uid),(f)=>f.review()];
  for(const mutate of mutations){const f=hubspotFixture();mutate(f);let calls=0;const a=createProviderAdapters(f.env,{clock:f.clock,fetcher:async()=>{calls++;throw Error('no egress permitted')}});assert.deepEqual(await a.hubspot(job('hubspot')),{ok:false,code:'manual_review'});assert.equal(calls,0);assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM provider_daily_quota').get().n,0);}
});
test('HubSpot consent/lease check repeats before outbound calls, holding a privacy review opened mid-flight',async()=>{
  const f=hubspotFixture(),calls=[];
  const a=createProviderAdapters(f.env,{clock:f.clock,fetcher:async(url,init)=>{calls.push({url,method:init.method});if(url.includes('/properties/'))return schema();if(url.includes('/pipelines/'))return pipeline();if(url.includes('/deals/'))return missing();if(url.includes('/contacts/')){f.review();return missing()}throw Error('unexpected write');}});
  assert.deepEqual(await a.hubspot(job('hubspot')),{ok:false,code:'manual_review'});assert.equal(calls.length,4);assert.ok(calls.every(x=>x.method==='GET'));
});
test('approved new inquiry remains legitimate without marketing opt-in and returns only verified provider acknowledgement',async()=>{
  const f=hubspotFixture();let contactCreated=false,dealCreated=false,posts=0;
  const a=createProviderAdapters(f.env,{clock:f.clock,fetcher:async(url,init)=>{
    const path=new URL(url).pathname;
    if(path.includes('/properties/'))return schema();if(path.includes('/pipelines/'))return pipeline();
    if(init.method==='POST'){posts++;const data=JSON.parse(init.body).properties;assert.ok(!('marketingConsent' in data)&&!('amount' in data)&&!('message' in data)&&!('budget' in data)&&!('country' in data));if(path.endsWith('/contacts')){contactCreated=true;return Response.json({id:'42'},{status:201})}if(path.endsWith('/deals')){dealCreated=true;return Response.json({id:'91'},{status:201})}}
    if(path.includes('/contacts/'))return contactCreated?contact():missing();if(path.includes('/deals/'))return dealCreated?deal():missing();throw Error('unexpected');
  }});
  assert.deepEqual(await a.hubspot(job('hubspot')),{ok:true,reference:'hubspot:deal:91'});assert.deepEqual(await a.hubspot(job('hubspot')),{ok:true,reference:'hubspot:deal:91'});assert.equal(posts,2);
  assert.equal((await a.hubspot(job('hubspot'))).code,'quota');assert.equal(posts,2);
});
test('explicit contact-only mode works without deal stage, no marketing or deal egress, retries are read-only',async()=>{
  const f=hubspotFixture(),env={...f.env,HUBSPOT_MODE:'contact_only',HUBSPOT_PIPELINE_ID:'',HUBSPOT_NEW_STAGE_ID:'',HUBSPOT_NEW_STAGE_LABEL:'',HUBSPOT_LEAD_PROPERTY:''};
  assert.deepEqual(createProviderAdapters({...env,HUBSPOT_MODE:'unknown'},{clock:f.clock}),{});
  assert.deepEqual(createProviderAdapters({...env,HUBSPOT_ENABLED:'false'},{clock:f.clock}),{});
  assert.deepEqual(createProviderAdapters({...env,HUBSPOT_NOTICE_VERIFIED:'false'},{clock:f.clock}),{});
  let created=false,posts=0;
  const adapter=createProviderAdapters(env,{clock:f.clock,fetcher:async(url,init)=>{
    assert.ok(new URL(url).pathname.startsWith('/crm/v3/objects/contacts'));
    if(init.method==='POST'){posts++;const properties=JSON.parse(init.body).properties;assert.equal(properties.email,base.data.email);assert.ok(Object.keys(properties).every(k=>['email','firstname','lastname','phone'].includes(k)));created=true;return Response.json({id:'42'},{status:201})}
    assert.equal(init.method,'GET');return created?contact():missing();
  }});
  assert.equal(adapter.hubspot.contactOnly,true);
  const expected={ok:true,partial:'contact_only',reference:'hubspot:contact:42'};
  assert.deepEqual(await adapter.hubspot(job('hubspot')),expected);assert.deepEqual(await adapter.hubspot(job('hubspot')),expected);assert.equal(posts,1);
});
test('contact-only mismatched identity and privacy recheck hold without mutating existing records',async()=>{
  for(const variant of ['identity','privacy']){
    const f=hubspotFixture(),calls=[];
    const a=createProviderAdapters({...f.env,HUBSPOT_MODE:'contact_only'},{clock:f.clock,fetcher:async(url,init)=>{
      calls.push(init.method);if(variant==='privacy'){f.review();return missing()}
      return Response.json({id:'42',archived:false,properties:{email:'different@example.invalid'}});
    }});
    assert.deepEqual(await a.hubspot(job('hubspot')),{ok:false,code:'manual_review'});assert.deepEqual(calls,['GET']);
  }
});
test('deal upgrade verifies the exact prior contact identity before any deal or contact write',async()=>{
  for(const variant of ['missing','mismatch']){
    const f=hubspotFixture(),calls=[];
    const a=createProviderAdapters(f.env,{clock:f.clock,fetcher:async(url,init)=>{
      calls.push(init.method);const path=new URL(url).pathname;
      if(path.includes('/properties/'))return schema();if(path.includes('/pipelines/'))return pipeline();if(path.includes('/deals/'))return missing();
      if(path.includes('/contacts/'))return variant==='missing'?missing():Response.json({id:'999',archived:false,properties:{email:base.data.email}});
      throw Error('unexpected');
    }});
    assert.deepEqual(await a.hubspot({...job('hubspot'),providerReference:'hubspot:contact:42'}),{ok:false,code:'manual_review'});assert.ok(calls.every(m=>m==='GET'));
  }
});
const sheetConfig={endpoint:'https://script.google.com/macros/s/synthetic-test-deployment/exec',secret:'synthetic-secret-that-is-not-real-012345'};
test('Sheets signs explicit minimal payload and follows only unauthenticated vetted ContentService redirect',async()=>{
  const clock=()=>1_800_000_000_000;let calls=0;
  const a=sheetsAdapter(sheetConfig,{clock,fetcher:async(url,init)=>{
    calls++;
    if(calls===1){
      assert.equal(url,sheetConfig.endpoint);assert.equal(init.method,'POST');
      const outer=JSON.parse(init.body),payload=JSON.parse(Buffer.from(outer.payload,'base64url').toString('utf8'));
      assert.equal(outer.version,1);assert.equal(outer.timestamp,clock()/1000);
      assert.equal(outer.signature,createHmac('sha256',sheetConfig.secret).update(String(outer.timestamp)+'\n'+outer.payload).digest('hex'));
      assert.equal(payload.reference,reference);assert.equal(payload.jobId,job('sheets').jobId);assert.equal(payload.data.email,base.data.email);assert.equal(payload.data.noticeVersion,'DR-LEADS-001');
      assert.equal(payload.estimate,null);assert.ok(!('message' in payload.data)&&!('budget' in payload.data)&&!('company' in payload.data)&&!('website' in payload.data));
      return new Response(null,{status:302,headers:{Location:'https://script.googleusercontent.com/macros/echo?synthetic=1'}});
    }
    assert.equal(url,'https://script.googleusercontent.com/macros/echo?synthetic=1');assert.equal(init.method,'GET');assert.equal(init.body,undefined);assert.equal(headers(init).get('Authorization'),null);
    return Response.json({ok:true,reference,jobId:job('sheets').jobId});
  }});
  assert.deepEqual(await a(job('sheets')),{ok:true,reference:'sheets:'+reference});assert.equal(calls,2);
});
test('Sheets denies malicious redirect and refuses generic HTTP200/mismatched acknowledgments',async()=>{
  let count=0;
  const a=sheetsAdapter(sheetConfig,{fetcher:async()=>{count++;return new Response(null,{status:302,headers:{Location:'https://evil.example.invalid/macros/echo'}})}});
  assert.deepEqual(await a(job('sheets')),{ok:false,code:'invalid_response'});assert.equal(count,1);
  const b=sheetsAdapter(sheetConfig,{fetcher:async()=>Response.json({ok:true,reference,jobId:'wrong'})});
  assert.deepEqual(await b(job('sheets')),{ok:false,code:'invalid_response'});
  const c=sheetsAdapter(sheetConfig,{fetcher:async()=>Response.json({ok:false,error:'quota',retryAfterMs:60000})});
  assert.deepEqual(await c(job('sheets')),{ok:false,code:'quota',retryAfterMs:60000});
});
const bc={destination:'customer_ack',token:'fake-key-123456789',templateId:1};
test('Brevo uses stable UUID idempotency key; accepted provider ID hashed; no free-text data or marketing',async()=>{
  const first=Date.now();let previous,attempts=0;
  const a=brevoAdapter(bc,{clock:()=>first+1000,fence:async(_,payload)=>{assert.equal(payload.to[0].email,base.data.email);return first},fetcher:async(url,init)=>{
    attempts++;assert.equal(url,'https://api.brevo.com/v3/smtp/email');assert.equal(headers(init).get('api-key'),bc.token);
    const body=JSON.parse(init.body);assert.equal(body.templateId,1);assert.deepEqual(body.params,{reference,kind:'project'});
    assert.match(body.headers.idempotencyKey,/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    if(previous)assert.equal(body.headers.idempotencyKey,previous);previous=body.headers.idempotencyKey;
    return Response.json({messageId:'<message@provider.invalid>'},{status:201});
  }});
  const result1=await a(job('customer_ack'));const result2=await a(job('customer_ack'));assert.match(result1.reference,/^brevo:sha256:[a-f0-9]{64}$/);assert.deepEqual(result2,result1);assert.equal(attempts,2);
});
test('Brevo duplicate, ambiguous acknowledgement, and expired idempotency window are manual review, never a fresh send',async()=>{
  const now=Date.now();let calls=0;
  const a=brevoAdapter(bc,{clock:()=>now,fence:async()=>now-26*60_000,fetcher:async()=>{calls++;throw Error('must never send')}});
  assert.deepEqual(await a(job('customer_ack')),{ok:false,code:'manual_review'});assert.equal(calls,0);
  const b=brevoAdapter(bc,{clock:()=>now,fence:async()=>now,fetcher:async()=>Response.json({code:'duplicate_parameter'},{status:400})});
  assert.deepEqual(await b(job('customer_ack')),{ok:false,code:'manual_review'});
  const c=brevoAdapter(bc,{clock:()=>now,fence:async()=>now,fetcher:async()=>Response.json({ok:true},{status:201})});
  assert.deepEqual(await c(job('customer_ack')),{ok:false,code:'manual_review'});
});
test('production adapter factory remains disabled without all verified settings and shared daily limits',()=>{
  assert.deepEqual(createProviderAdapters({}),{});assert.deepEqual(createProviderAdapters({OUTBOX_ENABLED:'true',DB:{}}),{});
  const env={OUTBOX_ENABLED:'true',DB:{},BREVO_ENABLED:'true',BREVO_DAILY_ATTEMPTS:'999',BREVO_API_KEY:'fake-key-123456789',INTAKE_HMAC_KEY:'fake-not-real-32-chars-secret-12345',BREVO_FOUNDER_ALERT_ENABLED:'true',BREVO_FOUNDER_EMAIL:'owner@example.invalid',BREVO_FOUNDER_TEMPLATE_ID:'12'};
  assert.deepEqual(createProviderAdapters(env),{});
  assert.deepEqual(Object.keys(createProviderAdapters({...env,BREVO_DAILY_ATTEMPTS:'20'})),['founder_alert']);
});
test('email attempt fence persists exact immutable payload and daily quota before network; config changes cannot resend',async()=>{
  const db=new DatabaseSync(':memory:');for(const name of ['0001_intake.sql','0002_provider_attempt.sql'])db.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
  // Minimal synthetic fixture, not remote or production data.
  db.prepare("INSERT INTO contacts VALUES (?,?,?,?,?)").run(contactId,'synthetic-email-hash',base.data.email,base.data.name,base.createdAt);
  db.prepare("INSERT INTO leads (id,public_reference,contact_id,kind,request_key,request_fingerprint,turnstile_key,payload_json,created_at) VALUES (?,?,?,?,?,?,?,?,?)").run(uid,reference,contactId,'project','request','fp','token',JSON.stringify(base.data),base.createdAt);
  const now=Date.now();db.prepare("UPDATE integration_outbox SET status='leased',lease_token=?,lease_expires_at=? WHERE id=?").run(base.leaseToken,now+120000,job('customer_ack').jobId);
  const D1={prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:async()=>stmt.get(...args)??null}}}}};
  const env={OUTBOX_ENABLED:'true',DB:D1,BREVO_ENABLED:'true',BREVO_DAILY_ATTEMPTS:'2',BREVO_API_KEY:'fake-key-123456789',INTAKE_HMAC_KEY:'fake-not-real-32-chars-secret-12345',BREVO_CUSTOMER_ACK_ENABLED:'true',BREVO_CUSTOMER_TEMPLATE_ID:'13'};
  let calls=0;const fetcher=async()=>{calls++;return Response.json({messageId:'<message@provider.invalid>'},{status:201})};
  const a=createProviderAdapters(env,{fetcher,clock:()=>now});assert.equal((await a.customer_ack(job('customer_ack'))).ok,true);assert.equal(calls,1);
  const row=db.prepare('SELECT first_attempt_at,request_fingerprint FROM integration_outbox WHERE id=?').get(job('customer_ack').jobId);assert.equal(row.first_attempt_at,now);assert.match(row.request_fingerprint,/^[a-f0-9]{64}$/);
  const b=createProviderAdapters({...env,BREVO_CUSTOMER_TEMPLATE_ID:'14'},{fetcher,clock:()=>now+1000});assert.deepEqual(await b.customer_ack(job('customer_ack')),{ok:false,code:'manual_review'});assert.equal(calls,1);
  const c=createProviderAdapters(env,{fetcher,clock:()=>now+2000});const result=await c.customer_ack(job('customer_ack'));assert.equal(result.code,'quota');assert.equal(calls,1);
});

test('portal signed projection only to exact authorized HTTPS origin; matching provider ack/version required',async()=>{
  const config={endpoint:'https://portal.example.invalid/api/intake-projection',origin:'https://portal.example.invalid',secret:'synthetic-portal-secret-0123456789'};
  const now=1_800_000_000_000;const pjob=job('portal');pjob.estimate={catalogVersion:'DR-PRICING-MASTER-001',currency:'INR',nonbinding:true,taxesAndExternalCostsExcluded:true,planId:'growth',months:3,discountPercent:8,standardMonthlyMinor:4999900,contractSubtotalMinor:13799700,savingsMinor:1199980};
  const a=portalAdapter(config,{clock:()=>now,fetcher:async(url,init)=>{
    assert.equal(url,config.endpoint);assert.equal(init.method,'POST');assert.equal(init.redirect,'manual');
    const outer=JSON.parse(init.body);assert.deepEqual(Object.keys(outer).sort(),['payload','signature','timestamp','version']);
    assert.equal(outer.signature,createHmac('sha256',config.secret).update(String(outer.timestamp)+'\n'+outer.payload).digest('hex'));
    const inner=JSON.parse(Buffer.from(outer.payload,'base64url').toString('utf8'));
    assert.deepEqual(inner,{jobId:pjob.jobId,reference,contactId,kind:'project',data:base.data,estimate:pjob.estimate,status:'new',createdAt:base.createdAt});
    return Response.json({ok:true,reference,jobId:pjob.jobId});
  }});
  assert.deepEqual(await a(pjob),{ok:true,reference:'portal:'+reference+':1'});
  let called=0;const b=portalAdapter({...config,endpoint:'https://evil.example.invalid/api/intake-projection'},{fetcher:async()=>{called++;throw Error('not allowed')}});
  assert.deepEqual(await b(pjob),{ok:false,code:'permanent'});assert.equal(called,0);
  const c=portalAdapter(config,{fetcher:async()=>Response.json({ok:true,reference,jobId:'wrong-version'})});
  assert.deepEqual(await c(pjob),{ok:false,code:'invalid_response'});
  const d=portalAdapter(config,{fetcher:async()=>new Response(null,{status:307,headers:{Location:'https://evil.example.invalid'}})});
  assert.deepEqual(await d(pjob),{ok:false,code:'invalid_response'});
  const e=portalAdapter(config,{fetcher:async()=>Response.json({error:'conflict'},{status:409})});
  assert.deepEqual(await e(pjob),{ok:false,code:'manual_review'});
});
test('portal destination remains pending until exact configuration and quota are explicitly enabled',()=>{
  const config={OUTBOX_ENABLED:'true',DB:{},DR_PORTAL_PROJECTION_ENABLED:'true',DR_PORTAL_PROJECTION_URL:'https://portal.example.invalid/api/intake-projection',DR_PORTAL_PROJECTION_ORIGIN:'https://portal.example.invalid',DR_PORTAL_PROJECTION_SECRET:'synthetic-portal-secret-not-production-12345678'};
  assert.deepEqual(createProviderAdapters(config),{});
  assert.deepEqual(Object.keys(createProviderAdapters({...config,DR_PORTAL_DAILY_JOBS:'10'})),['portal']);
});
