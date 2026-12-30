// Provider-authenticated, body-bounded, source-only intake. No outgoing network calls.
import {validateLead,InvalidInput,NOTICE_VERSION} from './contract.mjs';
import {keyedHash,findAccepted,persistLead} from './store.mjs';
export const CALENDAR_PATH='/api/v1/calendar/webhook';
export const TALLY_PATH='/api/v1/tally/webhook';
const MAX_WEBHOOK_BODY=65_536;
const DAY=86_400_000;
const text=new TextEncoder();
const invalid=()=>{throw new InvalidInput('invalid_input')};
const record=value=>value&&typeof value==='object'&&!Array.isArray(value);
const secret=value=>typeof value==='string'&&value.length>=32&&value.length<=4096;
const idPart='[A-Za-z0-9_-]{8,128}';
const userURI=new RegExp('^https://api\\.calendly\\.com/users/'+idPart+'$');
const typeURI=new RegExp('^https://api\\.calendly\\.com/event_types/'+idPart+'$');
const eventURI=new RegExp('^https://api\\.calendly\\.com/scheduled_events/'+idPart+'$');
const inviteeURI=new RegExp('^https://api\\.calendly\\.com/scheduled_events/'+idPart+'/invitees/'+idPart+'$');
function validURI(value,regex){return typeof value==='string'&&regex.test(value)}
function iso(value){
  if(typeof value!=='string'||value.length>40||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(value))invalid();
  const date=new Date(value);if(!Number.isFinite(date.getTime()))invalid();
  // Reject overflow-normalized dates (e.g. 30 Feb) rather than silently interpreting.
  if(date.toISOString().slice(0,19)!==value.slice(0,19))invalid();
  return date.toISOString();
}
export async function rawJSON(request){
  const contentType=request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
  if(contentType!=='application/json'||!request.body)invalid();
  const length=request.headers.get('Content-Length');
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_WEBHOOK_BODY))invalid();
  const reader=request.body.getReader();const chunks=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_WEBHOOK_BODY){await reader.cancel();invalid()}chunks.push(value)}
  const bytes=new Uint8Array(size);let index=0;for(const chunk of chunks){bytes.set(chunk,index);index+=chunk.byteLength}
  return bytes;
}
export function parseJSON(bytes){try {return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{invalid()}}
async function verifyHmac(key,bytes,digest){
  const cryptoKey=await crypto.subtle.importKey('raw',text.encode(key),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  return crypto.subtle.verify('HMAC',cryptoKey,digest,bytes);
}
function hexBytes(value){return Uint8Array.from(value.match(/../g),x=>Number.parseInt(x,16))}
export async function verifyCalendly(raw,header,key,now=Date.now()){
  if(typeof header!=='string'||header.length>256||!secret(key))return false;
  const fields=new Map();
  for(const part of header.split(',')){const match=/^\s*(t|v1)=([0-9a-f]+)\s*$/.exec(part);if(!match||fields.has(match[1]))return false;fields.set(match[1],match[2])}
  const timestamp=fields.get('t'),digest=fields.get('v1');
  if(fields.size!==2||!/^\d{10,12}$/.test(timestamp||'')||!(/^[0-9a-f]{64}$/.test(digest||''))||Math.abs(now/1000-Number(timestamp))>180)return false;
  const prefix=text.encode(timestamp+'.');const bytes=new Uint8Array(prefix.length+raw.length);bytes.set(prefix);bytes.set(raw,prefix.length);
  return verifyHmac(key,bytes,hexBytes(digest));
}
export async function verifyTally(payload,header,key){
  // Tally's documented signature is base64 HMAC of JSON.stringify(parsed webhook payload), unlike Calendly's raw-body signing.
  if(typeof header!=='string'||!(/^[A-Za-z0-9+/]{43}=$/.test(header))||!secret(key))return false;
  let bytes;try{bytes=Uint8Array.from(atob(header),x=>x.charCodeAt(0))}catch{return false}
  return verifyHmac(key,text.encode(JSON.stringify(payload)),bytes);
}
function calendarConfig(env){
  return env.CALENDLY_WEBHOOK_ENABLED==='true'&&env.DB&&secret(env.CALENDLY_WEBHOOK_SECRET)&&secret(env.INTAKE_HMAC_KEY)&&validURI(env.CALENDLY_CREATOR_URI,userURI)&&validURI(env.CALENDLY_HOST_USER_URI,userURI)&&validURI(env.CALENDLY_EVENT_TYPE_URI,typeURI);
}
export function validateCalendar(payload,env,now=Date.now()){
  if(!record(payload)||!['invitee.created','invitee.canceled'].includes(payload.event)||!record(payload.payload))invalid();
  if(payload.created_by!==env.CALENDLY_CREATOR_URI)return {denied:true};
  const p=payload.payload,s=p.scheduled_event;
  if(!record(s)||s.event_type!==env.CALENDLY_EVENT_TYPE_URI)return {denied:true};
  if(!Array.isArray(s.event_memberships)||s.event_memberships.length>64||!s.event_memberships.some(x=>record(x)&&x.user===env.CALENDLY_HOST_USER_URI))return {denied:true};
  if(!validURI(p.uri,inviteeURI)||!validURI(p.event,eventURI)||s.uri!==p.event||!p.uri.startsWith(p.event+'/invitees/'))invalid();
  if(typeof p.email!=='string'||p.email.length>180||!(/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(p.email)))invalid();
  const start=iso(s.start_time),end=iso(s.end_time),occurredAt=iso(payload.created_at);
  if(start>=end||Date.parse(occurredAt)>now+300_000)invalid();
  let old=null,replacement=null;
  for(const value of [p.old_invitee,p.new_invitee])if(value!==null&&value!==undefined&&(!validURI(value,inviteeURI)||value===p.uri))invalid();
  if(payload.event==='invitee.created'){
    if(p.status!=='active'||p.rescheduled!==false||p.new_invitee)invalid();
    if(p.old_invitee){old=p.old_invitee;replacement=p.uri;}
  } else {
    if(p.status!=='canceled'||typeof p.rescheduled!=='boolean'||p.old_invitee||Boolean(p.new_invitee)!==p.rescheduled)invalid();
    if(p.new_invitee){old=p.uri;replacement=p.new_invitee;}
  }
  return {kind:payload.event,invitee:p.uri,event:p.event,eventType:s.event_type,email:p.email.toLowerCase(),start,end,occurredAt,old,replacement};
}
async function saveCalendar(db,entry,key,now){
  const emailKey=await keyedHash(key,'email',entry.email);
  const normalized={kind:entry.kind,invitee:entry.invitee,event:entry.event,eventType:entry.eventType,emailKey,start:entry.start,end:entry.end,occurredAt:entry.occurredAt,old:entry.old,replacement:entry.replacement};
  const fp=await keyedHash(key,'calendar-event',JSON.stringify(normalized));
  const statements=[
    db.prepare('INSERT INTO calendar_webhook_events (invitee_uri,event_kind,event_uri,event_type_uri,contact_email_key,start_at,end_at,occurred_at,request_fingerprint,reschedule_old_uri,reschedule_new_uri,received_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(invitee_uri,event_kind) DO NOTHING').bind(entry.invitee,entry.kind,entry.event,entry.eventType,emailKey,entry.start,entry.end,entry.occurredAt,fp,entry.old,entry.replacement,new Date(now).toISOString())
  ];
  if(entry.old)statements.push(db.prepare('INSERT INTO calendar_reschedule_links(old_invitee_uri,new_invitee_uri) SELECT ?,? WHERE EXISTS(SELECT 1 FROM calendar_webhook_events WHERE invitee_uri=? AND event_kind=? AND request_fingerprint=?) ON CONFLICT(old_invitee_uri,new_invitee_uri) DO NOTHING').bind(entry.old,entry.replacement,entry.invitee,entry.kind,fp));
  statements.push(db.prepare('SELECT request_fingerprint FROM calendar_webhook_events WHERE invitee_uri=? AND event_kind=?').bind(entry.invitee,entry.kind));
  const result=await db.batch(statements);if(result.length!==statements.length||result.some(x=>!x.success))throw new Error('calendar_storage');
  const stored=result.at(-1).results?.[0];if(!stored)throw new Error('calendar_storage');
  return stored.request_fingerprint===fp;
}
const tallyFieldKey=/^question_[A-Za-z0-9_-]{3,128}$/;
function validTallyMapping(env){
  const fields=[env.TALLY_NAME_FIELD,env.TALLY_EMAIL_FIELD,env.TALLY_MESSAGE_FIELD,env.TALLY_NOTICE_FIELD];
  const cap=/^\d{1,3}$/.test(env.TALLY_DAILY_ATTEMPTS||'')?Number(env.TALLY_DAILY_ATTEMPTS):0;
  return secret(env.TALLY_WEBHOOK_SECRET)&&/^[A-Za-z0-9_-]{3,100}$/.test(env.TALLY_FORM_ID||'')&&['partner','feedback'].includes(env.TALLY_INQUIRY_KIND)&&fields.every(x=>typeof x==='string'&&tallyFieldKey.test(x))&&new Set(fields).size===fields.length&&/^[A-Za-z0-9_-]{8,128}$/.test(env.TALLY_NOTICE_OPTION_ID||'')&&env.TALLY_NOTICE_VERSION===NOTICE_VERSION&&cap>=1&&cap<=100;
}
// Legacy single configured form remains valid. Dual mode is explicit and complete,
// with a distinct secret for each known form and no ambiguous legacy fallback.
const tallySuffixes=['FORM_ID','WEBHOOK_SECRET','NAME_FIELD','EMAIL_FIELD','MESSAGE_FIELD','NOTICE_FIELD','NOTICE_OPTION_ID','NOTICE_VERSION','DAILY_ATTEMPTS'];
function tallyMappings(env){
  if(env.TALLY_WEBHOOK_ENABLED!=='true'||env.INTAKE_ENABLED!=='true'||!env.DB||!secret(env.INTAKE_HMAC_KEY))return null;
  const dual=['PARTNER','FEEDBACK'];
  const dualPresent=dual.some(kind=>tallySuffixes.some(s=>env['TALLY_'+kind+'_'+s]!==undefined));
  if(!dualPresent)return validTallyMapping(env)?[env]:null;
  // Explicit migration: remove legacy settings rather than retaining a silent fallback.
  if(tallySuffixes.some(s=>env['TALLY_'+s]!==undefined)||env.TALLY_INQUIRY_KIND!==undefined)return null;
  const mappings=dual.map(kind=>{
    const config={...env,TALLY_INQUIRY_KIND:kind.toLowerCase()};
    for(const suffix of tallySuffixes)config['TALLY_'+suffix]=env['TALLY_'+kind+'_'+suffix];
    return config;
  });
  if(mappings.some(x=>!validTallyMapping(x))||new Set(mappings.map(x=>x.TALLY_FORM_ID)).size!==2||new Set(mappings.map(x=>x.TALLY_WEBHOOK_SECRET)).size!==2)return null;
  return mappings;
}
export function validateTally(payload,env,now=Date.now()){
  if(!record(payload)||payload.eventType!=='FORM_RESPONSE'||!record(payload.data))invalid();
  const d=payload.data;
  if(d.formId!==env.TALLY_FORM_ID)return {denied:true};
  if(typeof d.submissionId!=='string'||!(/^[A-Za-z0-9_-]{3,128}$/.test(d.submissionId))||typeof payload.eventId!=='string'||!(/^[A-Za-z0-9_-]{8,128}$/.test(payload.eventId)))invalid();
  const created=Date.parse(iso(payload.createdAt)),submitted=Date.parse(iso(d.createdAt));
  if(created>now+300_000||submitted>created+300_000||now-created>2*DAY||now-submitted>2*DAY)invalid();
  if(!Array.isArray(d.fields)||d.fields.length>100||d.fields.some(x=>!record(x)||typeof x.key!=='string'||x.key.length>200))invalid();
  const get=(field,type)=>{const matches=d.fields.filter(x=>x.key===field);if(matches.length!==1||matches[0].type!==type)invalid();return matches[0].value};
  const notice=get(env.TALLY_NOTICE_FIELD,'CHECKBOXES');
  if(!Array.isArray(notice)||notice.length!==1||notice[0]!==env.TALLY_NOTICE_OPTION_ID)invalid();
  const name=get(env.TALLY_NAME_FIELD,'INPUT_TEXT'),email=get(env.TALLY_EMAIL_FIELD,'INPUT_EMAIL'),message=get(env.TALLY_MESSAGE_FIELD,'TEXTAREA');
  if(typeof message!=='string'||!message.trim())invalid();
  const {data}=validateLead({kind:env.TALLY_INQUIRY_KIND,name,email,message,marketingConsent:false,noticeVersion:NOTICE_VERSION},{requireTurnstile:false});
  return {submissionKey:d.formId+':'+d.submissionId,data};
}
async function tallyQuota(db,formId,limit,now){
  const window=Math.floor(now/DAY),expiration=(window+1)*DAY;
  const sql='INSERT INTO intake_rate(bucket,hits,expires_at) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE intake_rate.hits<? RETURNING hits';
  const global='global:'+window;
  const check=await db.prepare('SELECT hits FROM intake_rate WHERE bucket=?').bind(global).first();
  if(check&&check.hits>=500)return false;
  const form=await db.prepare(sql).bind('tally:'+formId+':'+window,expiration,limit).first();
  if(!form)return false;
  return Boolean(await db.prepare(sql).bind(global,expiration,500).first());
}
async function saveTally(env,record,now){
  const db=env.DB,key=env.INTAKE_HMAC_KEY;
  const [requestKey,fingerprint,emailKey,replayKey]=await Promise.all([
    keyedHash(key,'tally-request',record.submissionKey),keyedHash(key,'tally-lead-payload',JSON.stringify(record.data)),keyedHash(key,'email',record.data.email),keyedHash(key,'tally-replay',record.submissionKey)
  ]);
  const existing=await findAccepted(db,requestKey);
  if(existing)return existing.request_fingerprint===fingerprint?'accepted':'conflict';
  if(!await tallyQuota(db,env.TALLY_FORM_ID,Number(env.TALLY_DAILY_ATTEMPTS),now))return 'rate_limited';
  const id=crypto.randomUUID();
  const result=await persistLead(db,{id,reference:'DR-'+id,contactId:crypto.randomUUID(),emailKey,requestKey,fingerprint,tokenKey:replayKey,data:record.data,estimate:null,createdAt:new Date(now).toISOString(),source:'tally'});
  return result.status==='replay'?'conflict':result.status;
}
export async function handleWebhook(request,env,pathname,{clock=Date.now}={}){
  if(request.method!=='POST')return {error:'method_not_allowed',status:405,headers:{Allow:'POST'}};
  const calendar=pathname===CALENDAR_PATH;
  const mappings=calendar?null:tallyMappings(env);
  if(calendar?!calendarConfig(env):!mappings)return {error:'unavailable',status:503};
  const now=clock();
  try{
    const raw=await rawJSON(request);
    if(calendar){
      if(!await verifyCalendly(raw,request.headers.get('Calendly-Webhook-Signature'),env.CALENDLY_WEBHOOK_SECRET,now))return {error:'signature_invalid',status:401};
      const entry=validateCalendar(parseJSON(raw),env,now);if(entry.denied)return {error:'origin_denied',status:403};
      return await saveCalendar(env.DB,entry,env.INTAKE_HMAC_KEY,now)?{status:200,body:{status:'accepted'}}:{error:'conflict',status:409};
    }
    const payload=parseJSON(raw);
    // Untrusted form ID selects only a preconfigured key. Never try another
    // form's secret if authentication fails, and never persist before it passes.
    const mapping=mappings.length===1?mappings[0]:mappings.find(x=>payload?.data?.formId===x.TALLY_FORM_ID);
    if(!mapping)return {error:'origin_denied',status:403};
    if(!await verifyTally(payload,request.headers.get('Tally-Signature'),mapping.TALLY_WEBHOOK_SECRET))return {error:'signature_invalid',status:401};
    const entry=validateTally(payload,mapping,now);if(entry.denied)return {error:'origin_denied',status:403};
    const outcome=await saveTally(mapping,entry,now);
    if(outcome==='accepted')return {status:200,body:{status:'accepted'}};
    if(outcome==='rate_limited')return {error:outcome,status:429,headers:{'Retry-After':'3600'}};
    return {error:'conflict',status:409};
  }catch(e){
    if(e instanceof InvalidInput)return {error:'invalid_input',status:400};
    return {error:'unavailable',status:503};
  }
}
