// Only monotone suppression, never customer/partner identity, order change or email send.
import {rawJSON,parseJSON} from './webhooks.mjs';
import {keyedHash} from './store.mjs';
import {stopFollowup} from './followup.mjs';
export const INTERNAL_STOP_PATH='/api/v1/internal/followups/stop';
export const BREVO_STOP_PATH='/api/v1/followups/brevo-events';
export const BREVO_REPLY_PATH='/api/v1/followups/brevo-reply';
const text=new TextEncoder(), emailRx=/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u;
const referenceRx=/^DR-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const allowedReason=['reply','optout','rejected','converted','closed'];
const brevoReasons={unsubscribed:'optout',hard_bounce:'bounce',invalid_email:'rejected',spam:'spam',blocked:'blocked'};
const secret=s=>typeof s==='string'&&s.length>=32&&s.length<=4096;
const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
const validEmail=x=>typeof x==='string'&&x.length<=180&&emailRx.test(x);
const validIso=x=>typeof x==='string'&&x.length===24&&Number.isFinite(new Date(x).getTime())&&new Date(x).toISOString()===x;
const accepted=()=>({status:200,body:{status:'accepted'}});
const error=(code,status)=>({error:code,status});
function exactKeys(value,keys){return record(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k))}
function digestHex(bytes){return [...bytes].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function hash(v){return digestHex(new Uint8Array(await crypto.subtle.digest('SHA-256',text.encode(v))))}
async function bearerAuthorized(header,expected){
  if(typeof header!=='string'||header.length>4103||!header.startsWith('Bearer ')||!secret(expected))return false;
  const supplied=header.slice(7);if(supplied.length<32||/\s/.test(supplied))return false;
  const key=await crypto.subtle.importKey('raw',text.encode(expected),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  const signed=await crypto.subtle.sign('HMAC',key,text.encode(expected));
  return crypto.subtle.verify('HMAC',key,signed,text.encode(supplied));
}
async function signedRelay(payload,key,now){
  if(!exactKeys(payload,['version','timestamp','payload','signature'])||payload.version!==1||!Number.isSafeInteger(payload.timestamp)||Math.abs(now/1000-payload.timestamp)>300||typeof payload.payload!=='string'||!(/^[A-Za-z0-9_-]{16,4096}$/.test(payload.payload))||typeof payload.signature!=='string'||!(/^[0-9a-f]{64}$/.test(payload.signature)))return null;
  const k=await crypto.subtle.importKey('raw',text.encode(key),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  const signature=Uint8Array.from(payload.signature.match(/../g),x=>Number.parseInt(x,16));
  if(!await crypto.subtle.verify('HMAC',k,signature,text.encode(String(payload.timestamp)+'\n'+payload.payload)))return null;
  try{const bytes=Uint8Array.from(atob(payload.payload.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));return parseJSON(bytes)}catch{return null}
}
function messageId(value){
  // Brevo outbound API response uses angle brackets; webhook samples use a bare id.
  if(typeof value!=='string'||value.length>250)return null;
  const normalized=value.startsWith('<')?value:'<'+value+'>';
  return /^<[^<>\s]+@[^<>\s]+>$/.test(normalized)?normalized:null;
}
async function register(env,{contactId,reason,source,eventId,occurredAt},now){
  const key=env.INTAKE_HMAC_KEY;
  const eventKey=await keyedHash(key,'followup-stop-event',source+':'+eventId);
  const fingerprint=await keyedHash(key,'followup-stop-fingerprint',JSON.stringify({contactId,reason,source}));
  return await stopFollowup(env.DB,{eventKey,contactId,reason,source,occurredAt,registeredAt:new Date(now).toISOString(),fingerprint})?accepted():error('conflict',409);
}
async function internalStop(env,raw,now){
  const payload=await signedRelay(parseJSON(raw),env.DR_FOLLOWUP_STOP_RELAY_SECRET,now);
  if(!payload)return error('signature_invalid',401);
  if(!exactKeys(payload,['eventId','reference','reason','occurredAt'])||typeof payload.eventId!=='string'||!(/^[A-Za-z0-9_.:-]{8,128}$/.test(payload.eventId))||!referenceRx.test(payload.reference)||!allowedReason.includes(payload.reason)||!validIso(payload.occurredAt)||Date.parse(payload.occurredAt)>now+300_000)return error('invalid_input',400);
  const contact=await env.DB.prepare('SELECT contact_id FROM leads WHERE public_reference=?').bind(payload.reference).first();
  if(!contact)return error('not_found',404);
  return register(env,{contactId:contact.contact_id,reason:payload.reason,source:'internal',eventId:payload.eventId,occurredAt:payload.occurredAt},now);
}
async function brevoStop(env,p,now){
  const reason=record(p)&&Object.hasOwn(brevoReasons,p.event)?brevoReasons[p.event]:null;
  const providerMessage=record(p)?messageId(p['message-id']):null;
  if(!reason||!providerMessage||!Number.isSafeInteger(p.id)||String(p.id)!==env.BREVO_STOP_WEBHOOK_ID||!validEmail(p.email)||!Number.isSafeInteger(p.ts_event)||p.ts_event<0||p.ts_event>Math.floor(now/1000)+300)return error('invalid_input',400);
  const emailKey=await keyedHash(env.INTAKE_HMAC_KEY,'email',p.email.toLowerCase());
  const row=await env.DB.prepare('SELECT id FROM contacts WHERE email_key=?').bind(emailKey).first();
  // A provider-authenticated unsubscribe/bounce is honored for an existing known
  // contact even across other messages in this verified owner account. Never create a contact.
  if(!row)return accepted();
  return register(env,{contactId:row.id,reason,source:'brevo_event',eventId:String(p.id)+':'+p.event+':'+providerMessage+':'+emailKey,occurredAt:new Date(p.ts_event*1000).toISOString()},now);
}
async function replyStop(env,p,now){
  if(!record(p)||!Array.isArray(p.items)||p.items.length<1||p.items.length>16)return error('invalid_input',400);
  const approved=env.BREVO_FOLLOWUP_REPLY_TO.toLowerCase(),items=[];
  for(const item of p.items){
    if(!record(item)||!validEmail(item.From?.Address)||!Array.isArray(item.Recipients)||item.Recipients.length>32)return error('invalid_input',400);
    const recipient=item.Recipients.some(x=>{const address=typeof x==='string'?x:x?.Address;return typeof address==='string'&&address.toLowerCase()===approved});
    if(!recipient)return error('origin_denied',403);
    const reply=messageId(item.InReplyTo),id=messageId(item.MessageId);
    // Unthreaded mail is not asserted to be a verified response to our follow-up.
    // A configured human/CRM inbox must still relay genuine replies before egress is enabled.
    if(!reply||!id)continue;
    const emailKey=await keyedHash(env.INTAKE_HMAC_KEY,'email',item.From.Address.toLowerCase());
    items.push({emailKey,providerRef:'brevo:sha256:'+await hash(reply),replyId:id});
  }
  for(const item of items){
    const row=await env.DB.prepare(`SELECT c.id FROM contacts c JOIN leads l ON l.contact_id=c.id
      WHERE c.email_key=? AND (EXISTS(SELECT 1 FROM integration_outbox o WHERE o.lead_id=l.id AND o.destination='customer_ack' AND o.provider_reference=?)
      OR EXISTS(SELECT 1 FROM followup_jobs j WHERE j.lead_id=l.id AND j.provider_reference=?)) LIMIT 1`).bind(item.emailKey,item.providerRef,item.providerRef).first();
    if(!row)continue;
    // Provider-authenticated, reply mailbox matched, known sender + outbound message correlated.
    // Suppression alone is conservative; it does not authenticate the mailbox owner.
    const result=await register(env,{contactId:row.id,reason:'reply',source:'brevo_reply',eventId:item.replyId+':'+item.emailKey,occurredAt:new Date(now).toISOString()},now);
    if(result.status!==200)return result;
  }
  return accepted();
}
export async function handleFollowupStop(request,env,path,{clock=Date.now}={}){
  if(request.method!=='POST')return {...error('method_not_allowed',405),headers:{Allow:'POST'}};
  if(!env.DB||!secret(env.INTAKE_HMAC_KEY))return error('unavailable',503);
  const internal=path===INTERNAL_STOP_PATH,brevo=path===BREVO_STOP_PATH;
  const configured=internal?env.FOLLOWUP_STOP_RELAY_ENABLED==='true'&&secret(env.DR_FOLLOWUP_STOP_RELAY_SECRET):brevo?env.BREVO_STOP_WEBHOOK_ENABLED==='true'&&secret(env.BREVO_STOP_WEBHOOK_TOKEN)&&/^\d{1,16}$/.test(env.BREVO_STOP_WEBHOOK_ID||''):env.BREVO_REPLY_WEBHOOK_ENABLED==='true'&&secret(env.BREVO_REPLY_WEBHOOK_TOKEN)&&validEmail(env.BREVO_FOLLOWUP_REPLY_TO);
  if(!configured)return error('unavailable',503);
  if(!internal&&!await bearerAuthorized(request.headers.get('Authorization'),brevo?env.BREVO_STOP_WEBHOOK_TOKEN:env.BREVO_REPLY_WEBHOOK_TOKEN))return error('signature_invalid',401);
  try{
    const raw=await rawJSON(request);const now=clock();
    if(internal)return await internalStop(env,raw,now);
    const payload=parseJSON(raw);
    return brevo?await brevoStop(env,payload,now):await replyStop(env,payload,now);
  }catch(e){return e?.name==='InvalidInput'||e?.message==='invalid_input'?error('invalid_input',400):error('unavailable',503)}
}
