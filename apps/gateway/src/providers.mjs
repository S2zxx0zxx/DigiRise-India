// Server-only provider adapters. No remote operation unless a destination-specific gate,
// verified deployment settings and explicit quota budget have all been supplied.
import {keyedHash} from './store.mjs';
import {NOTICE_VERSION} from './contract.mjs';
const encoder=new TextEncoder();
const HUB='https://api.hubapi.com';
const BREVO='https://api.brevo.com/v3/smtp/email';
const uuidRx=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const externalRefRx=/^DR-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const emailRx=/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u;
const providerIdRx=/^\d{1,32}$/;
const failed=(code,retryAfterMs)=>({ok:false,code,...(Number.isFinite(retryAfterMs)?{retryAfterMs}:{})});
function isRecord(value){return value!==null&&typeof value==='object'&&!Array.isArray(value)}
function goodJob(job){
  return externalRefRx.test(job?.reference||'')&&uuidRx.test(job?.contactId||'')&&typeof job.jobId==='string'&&isRecord(job.data)&&typeof job.data.email==='string'&&job.data.email.length<=180&&emailRx.test(job.data.email);
}
function retryAfter(header,now=Date.now()){
  if(!header)return undefined;
  const value=/^\d+$/.test(header)?Number(header)*1000:Date.parse(header)-now;
  return Number.isFinite(value)?Math.max(0,Math.min(86_400_000,value)):undefined;
}
async function boundedJson(response,max=131_072){
  if(!response.body||!/^application\/(?:[a-z0-9.+-]*\+)?json(?:;|$)/i.test(response.headers.get('Content-Type')||''))return null;
  const reader=response.body.getReader();let count=0;const chunks=[];
  try{
    while(true){const {value,done}=await reader.read();if(done)break;count+=value.byteLength;if(count>max){await reader.cancel();return null;}chunks.push(value);}
    const bytes=new Uint8Array(count);let index=0;for(const c of chunks){bytes.set(c,index);index+=c.byteLength}
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  } catch{return null}
}
async function request(fetcher,url,{method='GET',headers={},body}={}){
  try{
    const res=await fetcher(url,{method,redirect:'manual',headers:{Accept:'application/json',...headers,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(8000)});
    if([301,302,303,307,308].includes(res.status))return {status:res.status,location:res.headers.get('Location'),value:null};
    return {status:res.status,retryAfterMs:retryAfter(res.headers.get('Retry-After')),value:await boundedJson(res)};
  }catch(e){return {status:0,code:e?.name==='TimeoutError'||e?.name==='AbortError'?'timeout':'unavailable'}}
}
function httpError(r){
  if(r.status===429)return failed('quota',r.retryAfterMs);
  if(r.status===0)return failed(r.code||'unavailable');
  if(r.status===408||r.status>=500)return failed('unavailable',r.retryAfterMs);
  if(r.status>=400&&r.status<500)return failed('permanent');
  return failed('invalid_response');
}
function idOf(row){return typeof row?.id==='string'&&providerIdRx.test(row.id)&&row.archived===false?row.id:null}
function hasContact(row,id){return Array.isArray(row?.associations?.contacts?.results)&&row.associations.contacts.results.some(x=>x?.id===id)}
// Existing contacts/deals are intentionally not overwritten. HubSpot keeps the sales stage
// authoritative. The verified unique deal property supplies conflict-safe creation on retries.
const hubspotProperty='dr_lead_reference';
const cleanLabel=value=>typeof value==='string'&&value.length>=1&&value.length<=100&&value.trim()===value&&!/[\u0000-\u001f\u007f]/u.test(value);
function canonicalTime(value){const time=typeof value==='string'?Date.parse(value):NaN;return Number.isFinite(time)&&new Date(time).toISOString()===value?time:null}
function validStage(row,config){
  if(!row||row.id!==config.pipeline||row.archived!==false||!Array.isArray(row.stages))return false;
  const stage=row.stages.filter(s=>s?.id===config.stage);
  if(stage.length!==1||stage[0].label!==config.stageLabel||stage[0].archived!==false)return false;
  const meta=stage[0].metadata,prob=meta?.probability;
  return typeof prob==='string'&&/^0\.\d+$/.test(prob)&&Number(prob)>0&&Number(prob)<1&&(meta.isClosed===undefined||meta.isClosed==='false'||meta.isClosed===false);
}
function validHubspotJob(job){
  return goodJob(job)&&job.jobId===job.reference.slice(3)+':1:hubspot'&&job.status==='new'&&job.data.noticeVersion===NOTICE_VERSION&&typeof job.data.marketingConsent==='boolean'&&canonicalTime(job.createdAt)!==null;
}
// Read the current accepted receipt, lease and immutable notice before each outbound call.
// Any privacy review for this contact conservatively holds future CRM work for manual
// reconciliation. An external call already in flight cannot be recalled atomically.
export async function hubspotPermit(db,job,eligibleFrom,now,{qaRequestKey=null}={}){
  if(qaRequestKey!==null&&!/^qa:[a-f0-9]{64}$/.test(qaRequestKey))return false;
  if(!validHubspotJob(job)||typeof job.leaseToken!=='string'||!job.leaseToken||canonicalTime(eligibleFrom)===null||job.createdAt<eligibleFrom||canonicalTime(job.createdAt)>now)return false;
  const row=await db.prepare(`SELECT 1 AS admitted FROM integration_outbox o JOIN leads l ON l.id=o.lead_id JOIN lead_consent c ON c.lead_id=l.id JOIN contacts k ON k.id=l.contact_id
    WHERE o.id=? AND o.destination='hubspot' AND o.status='leased' AND o.lease_token=? AND o.lease_expires_at>? AND o.entity_version=1 AND l.version=1 AND l.status='new'
    AND l.public_reference=? AND l.contact_id=? AND l.payload_json=? AND l.created_at=? AND c.notice_version=? AND c.marketing=? AND c.accepted_at=l.created_at AND k.email=?
    AND ((? IS NULL AND l.request_key NOT LIKE 'qa:%') OR l.request_key=?)
    AND NOT EXISTS(SELECT 1 FROM privacy_requests p WHERE p.contact_id=l.contact_id)`).bind(job.jobId,job.leaseToken,now,job.reference,job.contactId,JSON.stringify(job.data),job.createdAt,NOTICE_VERSION,Number(job.data.marketingConsent),job.data.email.toLowerCase(),qaRequestKey,qaRequestKey).first();
  return row?.admitted===1;
}
// Contact-only is an explicitly selected partial projection, never a deal ACK.
export function hubspotContactAdapter(config,{fetcher=fetch,permit}={}){
  const headers={Authorization:'Bearer '+config.token};
  return async job=>{
    if(!validHubspotJob(job)||typeof permit!=='function')return failed('permanent');
    const call=async(path,options={})=>await permit(job)?request(fetcher,HUB+path,{headers,...options}):{status:0,code:'manual_review'};
    const email=job.data.email.toLowerCase();
    const contactPath='/crm/v3/objects/contacts/'+encodeURIComponent(email)+'?idProperty=email&properties=email';
    let contact=await call(contactPath);
    if(contact.status===404){
      // Minimal identity only. Do not update an existing contact or enroll it.
      const [firstname,...rest]=String(job.data.name||'').split(/\s+/).filter(Boolean);
      const created=await call('/crm/v3/objects/contacts',{method:'POST',body:{properties:{email,...(firstname?{firstname}:{}),...(rest.length?{lastname:rest.join(' ')}:{}),...(job.data.phone?{phone:job.data.phone}:{})}}});
      if(created.status!==201&&created.status!==409)return httpError(created);
      contact=await call(contactPath);
      if(contact.status===404)return failed('unavailable');
    }
    if(contact.status!==200)return httpError(contact);
    const id=idOf(contact.value);
    if(!id||contact.value.properties?.email?.toLowerCase()!==email||!await permit(job))return failed('manual_review');
    return {ok:true,partial:'contact_only',reference:'hubspot:contact:'+id};
  };
}
export function hubspotAdapter(config,{fetcher=fetch,permit}={}){
  const prop=config.leadProperty;
  const headers={Authorization:'Bearer '+config.token};
  return async job=>{
    if(!validHubspotJob(job)||prop!==hubspotProperty||!configuredID(config.pipeline)||!configuredID(config.stage)||!cleanLabel(config.stageLabel)||typeof permit!=='function')return failed('permanent');
    const call=async(path,options={})=>await permit(job)?request(fetcher,HUB+path,{headers,...options}):{status:0,code:'manual_review'};
    // Enforce the actual provider unique-property schema before allowing any creation.
    const schema=await call('/crm/v3/properties/deals/'+encodeURIComponent(prop));
    if(schema.status!==200)return httpError(schema);
    if(schema.value?.name!==prop||schema.value?.hasUniqueValue!==true||schema.value?.type!=='string'||schema.value?.fieldType!=='text'||schema.value?.archived!==false)return failed('permanent');
    const email=job.data.email.toLowerCase();
    const dealPath='/crm/v3/objects/deals/'+encodeURIComponent(job.reference)+'?'+new URLSearchParams({idProperty:prop,properties:prop,associations:'contacts'}).toString();
    let deal=await call(dealPath);
    const newDeal=deal.status===404;
    const previousContact=typeof job.providerReference==='string'&&/^hubspot:contact:[0-9]{1,32}$/.test(job.providerReference)?job.providerReference.slice(16):null;
    if(!newDeal){
      if(deal.status!==200)return httpError(deal);
      if(!idOf(deal.value)||deal.value.properties?.[prop]!==job.reference)return failed('manual_review');
    }else{
      // A configured stage ID alone is not evidence that it remains an approved open
      // inquiry stage. Re-read the exact pipeline and owner-approved label before any POST.
      const pipeline=await call('/crm/v3/pipelines/deals/'+encodeURIComponent(config.pipeline));
      if(pipeline.status!==200)return httpError(pipeline);
      if(!validStage(pipeline.value,config))return failed('manual_review');
    }
    const contactPath='/crm/v3/objects/contacts/'+encodeURIComponent(email)+'?idProperty=email&properties=email';
    let contact=await call(contactPath);
    if(contact.status===404){
      // A pre-existing unique deal with a missing/conflicting contact is not permission
      // to create another contact or associate it. Hold the discrepancy for review.
      if(!newDeal||previousContact)return failed('manual_review');
      // No arbitrary update, no marketing enrollment, no free-text inquiry forwarded.
      const [firstname,...rest]=String(job.data.name||'').split(/\s+/).filter(Boolean);
      const created=await call('/crm/v3/objects/contacts',{method:'POST',body:{properties:{email,...(firstname?{firstname}:{}),...(rest.length?{lastname:rest.join(' ')}:{}),...(job.data.phone?{phone:job.data.phone}:{})}}});
      if(created.status!==201&&created.status!==409)return httpError(created);
      contact=await call(contactPath); // verify provider-owned identity after success/conflict
      if(contact.status===404)return failed('unavailable');
    }
    if(contact.status!==200)return httpError(contact);
    const contactProviderId=idOf(contact.value);
    if(!contactProviderId||contact.value.properties?.email?.toLowerCase()!==email||(previousContact&&previousContact!==contactProviderId))return failed('manual_review');
    if(newDeal){
      const created=await call('/crm/v3/objects/deals',{method:'POST',body:{properties:{dealname:'DigiRise inquiry '+job.reference,pipeline:config.pipeline,dealstage:config.stage,[prop]:job.reference},associations:[{to:{id:contactProviderId},types:[{associationCategory:'HUBSPOT_DEFINED',associationTypeId:3}]}]}});
      if(created.status!==201&&created.status!==409)return httpError(created);
      deal=await call(dealPath); // verify authoritative reference and association
      if(deal.status===404)return failed('unavailable');
    }
    if(deal.status!==200)return httpError(deal);
    const dealId=idOf(deal.value);
    if(!dealId||deal.value.properties?.[prop]!==job.reference||!hasContact(deal.value,contactProviderId)||!await permit(job))return failed('manual_review');
    return {ok:true,reference:'hubspot:deal:'+dealId};
  };
}
function b64url(bytes){let ascii='';for(const b of bytes)ascii+=String.fromCharCode(b);return btoa(ascii).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function hex(bytes){return [...bytes].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function hmac(secret,input){const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(input))))}
function validScriptURL(value){
  try{const url=new URL(value);return url.origin==='https://script.google.com'&&!url.username&&!url.password&&!url.search&&!url.hash&&/^\/macros\/s\/[A-Za-z0-9_-]{10,512}\/exec$/.test(url.pathname)?url.href:null}catch{return null}
}
function validRedirect(value){
  try{const url=new URL(value);return url.origin==='https://script.googleusercontent.com'&&!url.username&&!url.password&&url.pathname==='/macros/echo'&&!url.hash?url.href:null}catch{return null}
}
export function sheetsAdapter(config,{fetcher=fetch,clock=Date.now}={}){
  const endpoint=validScriptURL(config.endpoint);
  return async job=>{
    if(!endpoint||!goodJob(job)||job.jobId!==job.reference.slice(3)+':1:sheets')return failed('permanent');
    const data={kind:job.data.kind,name:job.data.name,email:job.data.email,...(job.data.phone?{phone:job.data.phone}:{}),...(job.data.planId?{planId:job.data.planId}:{}),...(job.data.tenure?{tenure:job.data.tenure}:{}),...(job.data.serviceIds?{serviceIds:job.data.serviceIds}:{}),marketingConsent:job.data.marketingConsent,noticeVersion:job.data.noticeVersion};
    const payload=b64url(encoder.encode(JSON.stringify({jobId:job.jobId,reference:job.reference,contactId:job.contactId,kind:data.kind,data,estimate:null,status:job.status,createdAt:job.createdAt})));
    const timestamp=Math.floor(clock()/1000);
    const signature=await hmac(config.secret,String(timestamp)+'\n'+payload);
    let r=await request(fetcher,endpoint,{method:'POST',body:{version:1,timestamp,payload,signature}});
    // GAS ContentService returns a one-time Google-hosted result. Follow exactly one vetted
    // 302/303 with GET, never forward signed payload or auth credentials to the redirect.
    if(r.status===302||r.status===303){const next=validRedirect(r.location);if(!next)return failed('invalid_response');r=await request(fetcher,next);}
    if(r.status!==200)return httpError(r);
    if(r.value?.ok!==true){
      if(r.value?.error==='quota')return failed('quota',Number.isFinite(r.value.retryAfterMs)?Math.min(86_400_000,Math.max(0,r.value.retryAfterMs)):undefined);
      if(r.value?.error==='unavailable')return failed('unavailable');
      return failed('manual_review');
    }
    if(r.value.reference!==job.reference||r.value.jobId!==job.jobId)return failed('invalid_response');
    return {ok:true,reference:'sheets:'+job.reference};
  };
}
function validPortalURL(endpoint,origin){
  try{
    const url=new URL(endpoint),base=new URL(origin);
    const hostRx=/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/;
    return base.origin===origin&&base.protocol==='https:'&&hostRx.test(base.hostname)&&!base.port&&!base.username&&!base.password&&url.origin===origin&&url.pathname==='/api/intake-projection'&&!url.search&&!url.hash&&!url.username&&!url.password?url.href:null;
  }catch{return null}
}
export function portalAdapter(config,{fetcher=fetch,clock=Date.now}={}){
  const endpoint=validPortalURL(config.endpoint,config.origin);
  return async job=>{
    if(!endpoint||!goodJob(job))return failed('permanent');
    const parts=job.jobId.split(':');
    if(parts.length!==3||parts[0]!==job.reference.slice(3)||!/^[1-9][0-9]{0,5}$/.test(parts[1])||parts[2]!=='portal')return failed('permanent');
    const payload=b64url(encoder.encode(JSON.stringify({jobId:job.jobId,reference:job.reference,contactId:job.contactId,kind:job.data.kind,data:job.data,estimate:job.estimate??null,status:job.status,createdAt:job.createdAt})));
    const timestamp=Math.floor(clock()/1000);
    const signature=await hmac(config.secret,String(timestamp)+'\n'+payload);
    const r=await request(fetcher,endpoint,{method:'POST',body:{version:1,timestamp,payload,signature}});
    if(r.status===409)return failed('manual_review');
    if(r.status!==200)return httpError(r);
    if(r.value?.ok!==true||r.value.reference!==job.reference||r.value.jobId!==job.jobId)return failed('invalid_response');
    return {ok:true,reference:'portal:'+job.reference+':'+parts[1]};
  };
}
async function sha256(value){return new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value)))}
async function jobUuid(value){
  const bytes=(await sha256(value)).slice(0,16);bytes[6]=(bytes[6]&15)|128;bytes[8]=(bytes[8]&63)|128;const s=hex(bytes);
  return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);
}
// Transactional email only: every duplicated/uncertain send is held for manual
// reconciliation once the provider-defined idempotency window cannot safely cover it.
export function brevoAdapter(config,{fetcher=fetch,fence,clock=Date.now}={}){
  return async job=>{
    const followup=config.destination==='followup';
    if(!goodJob(job))return failed('permanent');
    const expected=job.reference.slice(3)+':1:'+config.destination+(followup?':'+job.step:'');
    if(job.jobId!==expected||typeof fence!=='function'||(followup&&(![1,2,3].includes(job.step)||!emailRx.test(config.replyTo||''))))return failed('permanent');
    const recipient=config.destination==='founder_alert'?config.ownerEmail:job.data.email;
    if(!emailRx.test(recipient||''))return failed('permanent');
    const key=await jobUuid('DR-BREVO:'+job.jobId);
    const payload={to:[{email:recipient}],templateId:config.templateId,params:{reference:job.reference,kind:job.data.kind,...(followup?{step:job.step}:{})},...(followup?{replyTo:{email:config.replyTo}}:{}),headers:{idempotencyKey:key}};
    const first=await fence(job,payload);
    if(!Number.isFinite(first)||first<=0||clock()-first>=25*60_000||first>clock()+1000)return failed('manual_review');
    const r=await request(fetcher,BREVO,{method:'POST',headers:{'api-key':config.token},body:payload});
    // Brevo returns duplicate_parameter for a previous accepted key but not the original
    // message ID. Do not call that success or resend under a different key.
    if(r.value?.code==='duplicate_parameter')return failed('manual_review');
    if(r.status!==201)return httpError(r);
    const messageId=r.value?.messageId;
    if(typeof messageId!=='string'||messageId.length>250||!/^<[^<>\s]+@[^<>\s]+>$/.test(messageId))return failed('manual_review');
    // Store a stable opaque digest to correlate the actual provider ID without logging it.
    return {ok:true,reference:'brevo:sha256:'+hex(await sha256(messageId))};
  };
}
export async function reserveDaily(db,provider,cap,now){
  const day=86_400_000,window=Math.floor(now/day),expires=(window+1)*day;
  const result=await db.prepare('INSERT INTO provider_daily_quota(bucket,attempts,expires_at) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 WHERE provider_daily_quota.attempts<? RETURNING attempts').bind(provider+':'+window,expires,cap).first();
  return result?null:failed('quota',expires-now);
}
function boundedInteger(value,max){const n=typeof value==='string'&&/^\d+$/.test(value)?Number(value):0;return Number.isSafeInteger(n)&&n>=1&&n<=max?n:null}
function token(value){return typeof value==='string'&&value.length>=12&&value.length<=4096&&!/\s/.test(value)}
function configuredID(value){return typeof value==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(value)}
export function createProviderAdapters(env,{fetcher=fetch,clock=Date.now}={}){
  const adapters={};if(env.OUTBOX_ENABLED!=='true'||!env.DB)return adapters;
  const guard=(provider,cap,adapter)=>async job=>{const blocked=await reserveDaily(env.DB,provider,cap,clock());return blocked||adapter(job)};
  const hubCap=boundedInteger(env.HUBSPOT_DAILY_JOBS,200);
  const hubSince=canonicalTime(env.HUBSPOT_ELIGIBLE_FROM);
  if(env.HUBSPOT_ENABLED==='true'&&env.HUBSPOT_NOTICE_VERIFIED==='true'&&hubSince!==null&&hubSince<=clock()&&hubCap&&token(env.HUBSPOT_ACCESS_TOKEN)){
    const permit=job=>hubspotPermit(env.DB,job,env.HUBSPOT_ELIGIBLE_FROM,clock());
    const contactOnly=env.HUBSPOT_MODE==='contact_only';
    const dealMode=env.HUBSPOT_MODE===undefined||env.HUBSPOT_MODE==='deal';
    const adapter=contactOnly?hubspotContactAdapter({token:env.HUBSPOT_ACCESS_TOKEN},{fetcher,permit}):
      dealMode&&env.HUBSPOT_LEAD_PROPERTY===hubspotProperty&&configuredID(env.HUBSPOT_PIPELINE_ID)&&configuredID(env.HUBSPOT_NEW_STAGE_ID)&&cleanLabel(env.HUBSPOT_NEW_STAGE_LABEL)?
      hubspotAdapter({token:env.HUBSPOT_ACCESS_TOKEN,leadProperty:env.HUBSPOT_LEAD_PROPERTY,pipeline:env.HUBSPOT_PIPELINE_ID,stage:env.HUBSPOT_NEW_STAGE_ID,stageLabel:env.HUBSPOT_NEW_STAGE_LABEL},{fetcher,permit}):null;
    if(adapter){
      const send=guard('hubspot',hubCap,adapter);
      adapters.hubspot=async job=>await permit(job)?send(job):failed('manual_review');
      if(contactOnly)adapters.hubspot.contactOnly=true;
    }
  }
  const sheetCap=boundedInteger(env.SHEETS_DAILY_JOBS,200);
  if(env.SHEETS_ENABLED==='true'&&sheetCap&&validScriptURL(env.SHEETS_PROJECTION_URL)&&typeof env.SHEETS_PROJECTION_SECRET==='string'&&env.SHEETS_PROJECTION_SECRET.length>=32)adapters.sheets=guard('sheets',sheetCap,sheetsAdapter({endpoint:env.SHEETS_PROJECTION_URL,secret:env.SHEETS_PROJECTION_SECRET},{fetcher,clock}));
  const portalCap=boundedInteger(env.DR_PORTAL_DAILY_JOBS,200);
  if(env.DR_PORTAL_PROJECTION_ENABLED==='true'&&portalCap&&validPortalURL(env.DR_PORTAL_PROJECTION_URL,env.DR_PORTAL_PROJECTION_ORIGIN)&&typeof env.DR_PORTAL_PROJECTION_SECRET==='string'&&env.DR_PORTAL_PROJECTION_SECRET.length>=32)adapters.portal=guard('portal',portalCap,portalAdapter({endpoint:env.DR_PORTAL_PROJECTION_URL,origin:env.DR_PORTAL_PROJECTION_ORIGIN,secret:env.DR_PORTAL_PROJECTION_SECRET},{fetcher,clock}));
  const brevoCap=boundedInteger(env.BREVO_DAILY_ATTEMPTS,200);
  const fence=async(job,payload)=>{
    const fingerprint=await keyedHash(env.INTAKE_HMAC_KEY,'brevo-message',JSON.stringify(payload));
    const row=await env.DB.prepare("UPDATE integration_outbox SET first_attempt_at=COALESCE(first_attempt_at,?),request_fingerprint=COALESCE(request_fingerprint,?) WHERE id=? AND status='leased' AND lease_token=? AND lease_expires_at>? AND (request_fingerprint IS NULL OR request_fingerprint=?) RETURNING first_attempt_at").bind(clock(),fingerprint,job.jobId,job.leaseToken,clock(),fingerprint).first();
    return row?.first_attempt_at;
  };
  if(env.BREVO_ENABLED==='true'&&brevoCap&&token(env.BREVO_API_KEY)&&typeof env.INTAKE_HMAC_KEY==='string'&&env.INTAKE_HMAC_KEY.length>=32){
    for(const [destination,flag,template] of [['founder_alert','BREVO_FOUNDER_ALERT_ENABLED','BREVO_FOUNDER_TEMPLATE_ID'],['customer_ack','BREVO_CUSTOMER_ACK_ENABLED','BREVO_CUSTOMER_TEMPLATE_ID']]){
      const templateId=boundedInteger(env[template],1_000_000_000);
      if(env[flag]!=='true'||!templateId||(destination==='founder_alert'&&!emailRx.test(env.BREVO_FOUNDER_EMAIL||'')))continue;
      adapters[destination]=guard('brevo',brevoCap,brevoAdapter({destination,token:env.BREVO_API_KEY,templateId,ownerEmail:env.BREVO_FOUNDER_EMAIL},{fetcher,fence,clock}));
    }
  }
  return adapters;
}
