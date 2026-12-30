import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import {handle} from '../src/index.mjs';
import {CALENDAR_PATH,TALLY_PATH} from '../src/webhooks.mjs';

const origin='https://api.example.invalid';
const secret='synthetic-signing-key-only-123456789012345';
const owner='https://api.calendly.com/users/synthetic_owner_001';
const eventType='https://api.calendly.com/event_types/synthetic_consult_001';
const HmacKey='synthetic-hmac-key-for-intake-only-1234567890';
function fixture(){
  const sqlite=new DatabaseSync(':memory:');
  for(const migration of ['0001_intake.sql','0002_provider_attempt.sql','0003_portal_projection.sql','0004_signed_webhooks.sql','0005_followup_queue.sql'])sqlite.exec(readFileSync(new URL('../migrations/'+migration,import.meta.url),'utf8'));
  const DB={
    prepare(sql){
      const make=args=>{
        const statement=sqlite.prepare(sql);
        const exec=()=>/^\s*SELECT\b/i.test(sql)||/\bRETURNING\b/i.test(sql)?{success:true,results:statement.all(...args),meta:{changes:0}}:{success:true,results:[],meta:{changes:Number(statement.run(...args).changes)}};
        return {bind:(...params)=>make(params),exec,first:async()=>statement.get(...args)??null,run:async()=>exec()}
      };return make([])
    },
    async batch(statements){sqlite.exec('BEGIN');try{const results=statements.map(s=>s.exec());sqlite.exec('COMMIT');return results}catch(e){sqlite.exec('ROLLBACK');throw e}}
  };
  const env={DB,INTAKE_ENABLED:'true',INTAKE_HMAC_KEY:HmacKey,CALENDLY_WEBHOOK_ENABLED:'true',CALENDLY_WEBHOOK_SECRET:secret,CALENDLY_CREATOR_URI:owner,CALENDLY_HOST_USER_URI:owner,CALENDLY_EVENT_TYPE_URI:eventType,TALLY_WEBHOOK_ENABLED:'true',TALLY_WEBHOOK_SECRET:secret,TALLY_FORM_ID:'synthetic_form_001',TALLY_INQUIRY_KIND:'feedback',TALLY_NAME_FIELD:'question_nameField',TALLY_EMAIL_FIELD:'question_emailField',TALLY_MESSAGE_FIELD:'question_messageField',TALLY_NOTICE_FIELD:'question_noticeField',TALLY_NOTICE_OPTION_ID:'notice_option_001',TALLY_NOTICE_VERSION:'DR-LEADS-001',TALLY_DAILY_ATTEMPTS:'10'};
  const count=tab=>sqlite.prepare('SELECT COUNT(*) AS n FROM '+tab).get().n;
  const submit=(pathname,raw,signature,extra={})=>handle(new Request(origin+pathname,{method:'POST',headers:{'Content-Type':'application/json',[pathname===CALENDAR_PATH?'Calendly-Webhook-Signature':'Tally-Signature']:signature},body:raw}),{...env,...extra},{fetcher:async()=>{throw Error('no outbound network authorized')},logger:{warn(){}}});
  const cal=(p,{timestamp=Math.floor(Date.now()/1000),key=secret,raw=JSON.stringify(p),extra={}}={})=>submit(CALENDAR_PATH,raw,'t='+timestamp+',v1='+createHmac('sha256',key).update(timestamp+'.'+raw).digest('hex'),extra);
  const tally=(p,{key=secret,raw=JSON.stringify(p),extra={}}={})=>submit(TALLY_PATH,raw,createHmac('sha256',key).update(JSON.stringify(p)).digest('base64'),extra);
  return {sqlite,env,count,submit,cal,tally};
}
const ev=id=>'https://api.calendly.com/scheduled_events/synthetic_event_'+id;
const inv=id=>ev(id)+'/invitees/synthetic_invitee_'+id;
function event(id,eventKind='invitee.created',old=null,replacement=null){
  return {event:eventKind,created_by:owner,created_at:new Date().toISOString(),payload:{uri:inv(id),event:ev(id),email:'calendar@example.invalid',name:'Private Name',status:eventKind==='invitee.created'?'active':'canceled',rescheduled:eventKind==='invitee.canceled'&&Boolean(replacement),old_invitee:old,new_invitee:replacement,cancel_url:'https://example.invalid/private-secret-cancel',questions_and_answers:[{answer:'private answer'}],scheduled_event:{uri:ev(id),event_type:eventType,event_memberships:[{user:owner,user_email:'private@example.invalid'}],start_time:'2027-01-03T09:00:00.000Z',end_time:'2027-01-03T09:30:00.000Z',location:{location:'private meeting link'}}}};
}
const status=(f,id)=>f.sqlite.prepare('SELECT status,replaces_invitee,replaced_by_invitee FROM calendar_bookings WHERE invitee_uri=?').get(inv(id));
test('Calendar proves booking only from signed owner-scoped provider create; replay dedup and private payload minimization',async()=>{
  const f=fixture();const p=event('one');const first=await f.cal(p),second=await f.cal(p);assert.equal(first.status,200);assert.equal(second.status,200);
  assert.equal(f.count('calendar_webhook_events'),1);assert.equal(status(f,'one').status,'confirmed');assert.equal(f.count('leads'),0);
  const stored=JSON.stringify(f.sqlite.prepare('SELECT * FROM calendar_webhook_events').all());
  for(const sensitive of ['calendar@example.invalid','Private Name','private-secret-cancel','private answer','private meeting link','private@example.invalid'])assert.equal(stored.includes(sensitive),false);
});
test('Calendar rejects raw-body tamper, stale/future signatures, invalid creator, host and event type without writes',async()=>{
  const f=fixture(),p=event('one'),raw=JSON.stringify(p),timestamp=Math.floor(Date.now()/1000),signature='t='+timestamp+',v1='+createHmac('sha256',secret).update(timestamp+'.'+raw).digest('hex');
  assert.equal((await f.submit(CALENDAR_PATH,raw+' ',signature)).status,401);
  assert.equal((await f.cal(p,{timestamp:timestamp-181})).status,401);
  assert.equal((await f.cal(p,{timestamp:timestamp+181})).status,401);
  assert.equal((await f.cal(p,{key:'x'.repeat(32)})).status,401);
  assert.equal((await f.cal({...p,created_by:'https://api.calendly.com/users/unrelated_owner'})).status,403);
  const wrongHost=structuredClone(p);wrongHost.payload.scheduled_event.event_memberships=[{user:'https://api.calendly.com/users/unrelated_owner'}];
  assert.equal((await f.cal(wrongHost)).status,403);
  const wrongType=structuredClone(p);wrongType.payload.scheduled_event.event_type='https://api.calendly.com/event_types/unrelated_event';
  assert.equal((await f.cal(wrongType)).status,403);
  assert.equal(f.count('calendar_webhook_events'),0);
});
test('Calendar normal cancel received before create stays cancelled and never fabricates confirmed time before create',async()=>{
  const f=fixture();assert.equal((await f.cal(event('one','invitee.canceled'))).status,200);assert.equal(status(f,'one').status,'cancelled');
  const before=f.sqlite.prepare('SELECT confirmed_at,confirmed_start_at FROM calendar_bookings').get();assert.equal(before.confirmed_at,null);assert.equal(before.confirmed_start_at,null);
  assert.equal((await f.cal(event('one'))).status,200);assert.equal(status(f,'one').status,'cancelled');assert.equal(f.count('calendar_webhook_events'),2);
});
test('Calendar reschedule arrives new-first or cancel-first and links instead of generating duplicate active booking; chained reschedules',async()=>{
  const f=fixture();await f.cal(event('one'));const cancel=event('one','invitee.canceled',null,inv('two')),created=event('two','invitee.created',inv('one'));
  assert.equal((await f.cal(created)).status,200);assert.equal(status(f,'one').status,'rescheduled');assert.equal(status(f,'two').status,'confirmed');
  assert.equal((await f.cal(cancel)).status,200);assert.equal(f.count('calendar_reschedule_links'),1);
  assert.equal((await f.cal(event('two','invitee.canceled',null,inv('three')))).status,200);assert.equal(status(f,'three'),undefined);
  assert.equal(status(f,'two').status,'rescheduled');assert.equal((await f.cal(event('three','invitee.created',inv('two')))).status,200);assert.equal(status(f,'three').status,'confirmed');
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) n FROM calendar_bookings WHERE status='confirmed'").get().n,1);
  assert.equal(f.count('calendar_reschedule_links'),2);
});
test('Calendar conflicting duplicate event or divergent old->new link cannot change confirmed ledger',async()=>{
  const f=fixture();const p=event('one');await f.cal(p);const incompatible=structuredClone(p);incompatible.payload.scheduled_event.start_time='2027-01-03T09:05:00.000Z';assert.equal((await f.cal(incompatible)).status,409);
  await f.cal(event('two','invitee.created',inv('one')));
  const conflict=await f.cal(event('one','invitee.canceled',null,inv('three')));assert.equal(conflict.status,503);
  assert.equal(f.count('calendar_webhook_events'),2);assert.equal(f.count('calendar_reschedule_links'),1);assert.equal(status(f,'one').replaced_by_invitee,inv('two'));
});
test('Calendar cycle rolls back and malformed content fails bounded and closed',async()=>{
  const f=fixture();await f.cal(event('one','invitee.created',inv('two')));
  assert.equal((await f.cal(event('two','invitee.created',inv('one')))).status,503);assert.equal(f.count('calendar_webhook_events'),1);assert.equal(f.count('calendar_reschedule_links'),1);
  assert.equal((await f.cal(event('one'),{raw:'x'.repeat(66_000)})).status,400);
  assert.equal((await f.cal(event('one'),{extra:{CALENDLY_WEBHOOK_ENABLED:'false'}})).status,503);
});
function tallyPayload(id='submission_001'){
  const now=new Date().toISOString();
  return {eventId:'synthetic_event_'+id,eventType:'FORM_RESPONSE',createdAt:now,data:{formId:'synthetic_form_001',submissionId:id,createdAt:now,submissionPdfUrl:'https://tally.so/private?accessToken=sensitive-token',fields:[{key:'question_nameField',type:'INPUT_TEXT',value:'Synthetic Feedback'},{key:'question_emailField',type:'INPUT_EMAIL',value:'feedback@example.invalid'},{key:'question_messageField',type:'TEXTAREA',value:'Approved supplemental feedback'},{key:'question_noticeField',type:'CHECKBOXES',value:['notice_option_001']},{key:'question_unmapped_private',type:'HIDDEN_FIELDS',value:'sensitive-unmapped'}]}};
}
test('Tally verified supplemental submission uses same durable lead/outbox; submission ID retry is idempotent, no raw tokens or marketing',async()=>{
  const f=fixture();const payload=tallyPayload();assert.equal((await f.tally(payload,{raw:JSON.stringify(payload,null,2)})).status,200);
  assert.equal((await f.tally({...payload,eventId:'another_event_id_retry'})).status,200);
  assert.equal(f.count('leads'),1);assert.equal(f.count('contacts'),1);assert.equal(f.count('integration_outbox'),5);assert.equal(f.count('lead_consent'),1);
  const row=f.sqlite.prepare('SELECT intake_source,payload_json FROM leads').get();assert.equal(row.intake_source,'tally');
  const data=JSON.parse(row.payload_json);assert.equal(data.kind,'feedback');assert.equal(data.marketingConsent,false);assert.equal(data.message,'Approved supplemental feedback');assert.ok(!row.payload_json.includes('sensitive'));
  assert.equal(f.sqlite.prepare('SELECT actor FROM lead_audit').get().actor,'tally_webhook');
});
test('Tally rejects invalid signature, wrong form, missing notice, wrong field type, replay conflict and old delivery',async()=>{
  const f=fixture(),p=tallyPayload();
  assert.equal((await f.tally(p,{key:'x'.repeat(32)})).status,401);
  const wrongForm=structuredClone(p);wrongForm.data.formId='unrelated_form';assert.equal((await f.tally(wrongForm)).status,403);
  const noNotice=structuredClone(p);noNotice.data.fields[3].value=[];assert.equal((await f.tally(noNotice)).status,400);
  const wrongType=structuredClone(p);wrongType.data.fields[0].type='HIDDEN_FIELDS';assert.equal((await f.tally(wrongType)).status,400);
  const old=structuredClone(p);old.createdAt=new Date(Date.now()-3*86_400_000).toISOString();old.data.createdAt=old.createdAt;assert.equal((await f.tally(old)).status,400);
  assert.equal(f.count('leads'),0);await f.tally(p);
  const conflict=structuredClone(p);conflict.data.fields[2].value='different feedback';assert.equal((await f.tally(conflict)).status,409);assert.equal(f.count('leads'),1);
});
test('Tally supplemental-kind guard and native shared quota, accepted retries remain idempotent',async()=>{
  const f=fixture(),p=tallyPayload();assert.equal((await f.tally(p,{extra:{TALLY_INQUIRY_KIND:'project'}})).status,503);
  assert.equal((await f.tally(p,{extra:{TALLY_DAILY_ATTEMPTS:'1'}})).status,200);
  assert.equal((await f.tally(p,{extra:{TALLY_DAILY_ATTEMPTS:'1'}})).status,200);
  assert.equal((await f.tally(tallyPayload('submission_002'),{extra:{TALLY_DAILY_ATTEMPTS:'1'}})).status,429);
  assert.equal(f.count('leads'),1);
});

test('Calendar contradictory plain cancellation versus reschedule evidence cannot supersede legitimate prior state',async()=>{
  const f=fixture();await f.cal(event('one','invitee.canceled'));
  assert.equal((await f.cal(event('two','invitee.created',inv('one')))).status,503);
  assert.equal(status(f,'one').status,'cancelled');assert.equal(status(f,'two'),undefined);
  const g=fixture();await g.cal(event('two','invitee.created',inv('one')));
  assert.equal((await g.cal(event('one','invitee.canceled'))).status,503);
  assert.equal(status(g,'two').status,'confirmed');assert.equal(g.count('calendar_reschedule_links'),1);
});

test('dual signed Tally maps separately scoped partner and feedback forms, secrets, consent and quotas',async()=>{
  const f=fixture(), legacy=['FORM_ID','WEBHOOK_SECRET','INQUIRY_KIND','NAME_FIELD','EMAIL_FIELD','MESSAGE_FIELD','NOTICE_FIELD','NOTICE_OPTION_ID','NOTICE_VERSION','DAILY_ATTEMPTS'];
  const extra=Object.fromEntries(legacy.map(x=>['TALLY_'+x,undefined]));
  const keys={PARTNER:'synthetic-partner-signing-key-only-0123456789',FEEDBACK:'synthetic-feedback-signing-key-only-0123456789'};
  for(const kind of ['PARTNER','FEEDBACK']){
    Object.assign(extra,Object.fromEntries(Object.entries({FORM_ID:'synthetic_'+kind.toLowerCase()+'_form',WEBHOOK_SECRET:keys[kind],NAME_FIELD:'question_'+kind+'_name',EMAIL_FIELD:'question_'+kind+'_email',MESSAGE_FIELD:'question_'+kind+'_message',NOTICE_FIELD:'question_'+kind+'_notice',NOTICE_OPTION_ID:'notice_'+kind+'_001',NOTICE_VERSION:'DR-LEADS-001',DAILY_ATTEMPTS:'1'}).map(([k,v])=>['TALLY_'+kind+'_'+k,v])));
  }
  const payload=(kind,id='same_submission_001')=>{
    const p=tallyPayload(id);p.data.formId=extra['TALLY_'+kind+'_FORM_ID'];
    const fields=p.data.fields.slice(0,4);for(const [i,name] of ['NAME','EMAIL','MESSAGE','NOTICE'].entries())fields[i].key=extra['TALLY_'+kind+'_'+name+'_FIELD'];
    fields[3].value=[extra['TALLY_'+kind+'_NOTICE_OPTION_ID']];p.data.fields=fields;return p;
  };
  const partner=payload('PARTNER'),feedback=payload('FEEDBACK');
  const send=(p,key=keys.PARTNER,more={})=>f.tally(p,{key,extra:{...extra,...more}});
  assert.equal((await send(partner,keys.FEEDBACK)).status,401);
  assert.equal((await send(feedback,keys.PARTNER)).status,401);
  assert.equal((await send({...partner,data:{...partner.data,formId:'unknown_form'}})).status,403);
  const wrong=structuredClone(partner);wrong.data.fields[3].value=[extra.TALLY_FEEDBACK_NOTICE_OPTION_ID];
  assert.equal((await send(wrong)).status,400);
  const duplicate=structuredClone(partner);duplicate.data.fields.push(duplicate.data.fields[3]);assert.equal((await send(duplicate)).status,400);
  assert.equal((await send(partner,keys.PARTNER,{TALLY_FEEDBACK_FORM_ID:extra.TALLY_PARTNER_FORM_ID})).status,503);
  assert.equal((await send(partner,keys.PARTNER,{TALLY_FEEDBACK_WEBHOOK_SECRET:keys.PARTNER})).status,503);
  assert.equal((await send(partner,keys.PARTNER,{TALLY_FEEDBACK_NOTICE_FIELD:undefined})).status,503);
  assert.equal((await send(partner,keys.PARTNER,{TALLY_FORM_ID:'ambiguous_legacy_form'})).status,503);
  assert.equal(f.count('leads'),0);
  assert.equal((await send(partner)).status,200);
  assert.equal((await send(partner)).status,200);
  assert.equal((await send(payload('PARTNER','other_submission_001'))).status,429);
  // Same submission ID on a second form is independent and its quota unaffected.
  assert.equal((await send(feedback,keys.FEEDBACK)).status,200);
  assert.equal((await send(feedback,keys.FEEDBACK)).status,200);
  assert.equal((await send(payload('FEEDBACK','other_submission_001'),keys.FEEDBACK)).status,429);
  assert.equal(f.count('leads'),2);assert.equal(f.count('contacts'),1);assert.equal(f.count('integration_outbox'),10);
  assert.deepEqual(f.sqlite.prepare('SELECT kind FROM leads ORDER BY kind').all().map(x=>x.kind),['feedback','partner']);
  assert.ok(f.sqlite.prepare('SELECT payload_json FROM leads').all().every(x=>JSON.parse(x.payload_json).marketingConsent===false));
});
