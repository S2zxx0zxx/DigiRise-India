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
