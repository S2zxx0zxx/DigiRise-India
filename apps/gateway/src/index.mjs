import {ACTION, NOTICE_VERSION, InvalidInput, readJson, validateLead, estimate} from './contract.mjs';
import {keyedHash, findAccepted, claimRate, persistLead} from './store.mjs';
import {leaseJob,sweepOutbox} from './outbox.mjs';
import {createProviderAdapters,hubspotContactAdapter,hubspotPermit,reserveDaily} from './providers.mjs';
import {CALENDAR_PATH,TALLY_PATH,handleWebhook} from './webhooks.mjs';
import {INTERNAL_STOP_PATH,BREVO_STOP_PATH,BREVO_REPLY_PATH,handleFollowupStop} from './followup-stop.mjs';
import {planFollowups,expireFollowups} from './followup.mjs';
import {PRIVACY_PATH,handlePrivacy} from './privacy.mjs';

const LEADS='/api/v1/leads';
const HEALTH='/api/v1/health';
const QA='/api/internal/qa/website-inquiry';
const CAPTCHA='https://challenges.cloudflare.com/turnstile/v0/siteverify';
const errors={signature_invalid:401,invalid_input:400,origin_denied:403,captcha_failed:403,captcha_unavailable:503,conflict:409,rate_limited:429,unavailable:503,not_found:404,method_not_allowed:405};
function response(requestId, body, status, origin, extra={}) {
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Vary':'Origin','X-Request-ID':requestId,...extra};
  if(origin)headers['Access-Control-Allow-Origin']=origin;
  return new Response(body===null?null:JSON.stringify(body),{status,headers});
}
function allowedOrigins(env) {
  const configured=String(env.ALLOWED_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean);
  return new Set(configured.filter(x=>{try{const url=new URL(x);return url.protocol==='https:'&&url.origin===x&&!url.username&&!url.password;}catch{return false;}}));
}
function ipAddress(request) {
  // Trusted only at a Cloudflare Worker edge, never X-Forwarded-For; local synthetic harness sets its own test header.
  const ip=request.headers.get('CF-Connecting-IP');
  return ip&&ip.length<=64&&/^[a-f\d:.]+$/i.test(ip)?ip:null;
}
async function verifyCaptcha(secret,token,hostname,ip,fetcher) {
  try {
    const result=await fetcher(CAPTCHA,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret,response:token,remoteip:ip,idempotency_key:crypto.randomUUID()}),signal:AbortSignal.timeout(5000)});
    if(!result.ok)return 'captcha_unavailable';
    const value=await result.json();
    if(!value||typeof value.success!=='boolean')return 'captcha_unavailable';
    if(!value.success)return Array.isArray(value['error-codes'])&&value['error-codes'].some(x=>x==='internal-error'||x==='invalid-input-secret'||x==='missing-input-secret')?'captcha_unavailable':'captcha_failed';
    if(value.hostname!==hostname||value.action!==ACTION)return 'captcha_failed';
    const time=Date.parse(value.challenge_ts);
    if(!Number.isFinite(time)||time>Date.now()+60_000||Date.now()-time>300_000)return 'captcha_failed';
    return null;
  } catch {return 'captcha_unavailable';}
}
// Private local relay QA, never included in the public landing bundle or normal scheduler.
// No general provider/notice activation; a distinct per-run token gates one fixed owner receipt.
function canonicalTime(value){const t=typeof value==='string'?Date.parse(value):NaN;return Number.isFinite(t)&&new Date(t).toISOString()===value?t:null;}
const qaTokenRx=/^[A-Za-z0-9_-]{43,86}$/;
const qaFlags=['INTAKE_ENABLED','OUTBOX_ENABLED','HUBSPOT_ENABLED','BREVO_ENABLED','BREVO_CUSTOMER_ACK_ENABLED','BREVO_FOUNDER_ALERT_ENABLED','BREVO_REPLY_WEBHOOK_ENABLED','BREVO_STOP_WEBHOOK_ENABLED','CALENDLY_WEBHOOK_ENABLED','DR_PORTAL_PROJECTION_ENABLED','FOLLOWUP_EGRESS_ENABLED','FOLLOWUP_PLAN_ENABLED','FOLLOWUP_STOP_FEED_VERIFIED','FOLLOWUP_STOP_RELAY_ENABLED','FOLLOWUP_TEMPLATE_VERIFIED','PRIVACY_REVIEW_ENABLED','SHEETS_ENABLED','TALLY_WEBHOOK_ENABLED'];
function qaConfig(env,now){
  const start=canonicalTime(env.QA_OWNER_START),end=canonicalTime(env.QA_OWNER_END);
  if(env.QA_OWNER_ENABLED!=='true'||env.HUBSPOT_NOTICE_VERIFIED==='true'||qaFlags.some(k=>env[k]==='true')||String(env.ALLOWED_ORIGINS||'')!==''||!env.DB||!qaTokenRx.test(env.QA_OWNER_SECRET||'')||typeof env.QA_OWNER_EMAIL!=='string'||env.QA_OWNER_EMAIL!==env.QA_OWNER_EMAIL.toLowerCase()||!/^\S+@[^\s@]+\.[^\s@]+$/u.test(env.QA_OWNER_EMAIL)||typeof env.HUBSPOT_ACCESS_TOKEN!=='string'||env.HUBSPOT_ACCESS_TOKEN.length<12||env.HUBSPOT_ACCESS_TOKEN.length>4096||/\s/.test(env.HUBSPOT_ACCESS_TOKEN)||typeof env.QA_OWNER_HOST!=='string'||!/^digirise-intake-candidate\.[a-z0-9-]+\.workers\.dev$/.test(env.QA_OWNER_HOST)||typeof env.INTAKE_HMAC_KEY!=='string'||env.INTAKE_HMAC_KEY.length<32||typeof env.TURNSTILE_SECRET!=='string'||!env.TURNSTILE_SECRET||start===null||end===null||start>=end||end-start>900000||now<start||now>=end)return null;
  let origin;try{origin=new URL(env.QA_OWNER_ORIGIN);if(origin.origin!==env.QA_OWNER_ORIGIN||origin.protocol!=='http:'||!['localhost','127.0.0.1'].includes(origin.hostname)||!origin.port)return null;}catch{return null;}
  return {start,end,origin:origin.origin,hostname:origin.hostname};
}
async function qaAuthorized(env,request){
  const cfg=qaConfig(env,Date.now()),header=request.headers.get('Authorization')||'';
  if(!cfg||request.method!=='POST'||request.headers.get('Origin')!==cfg.origin||new URL(request.url).hostname!==env.QA_OWNER_HOST||!header.startsWith('Bearer ')||!qaTokenRx.test(header.slice(7)))return null;
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.QA_OWNER_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  const msg=new TextEncoder().encode('DigiRise staging private owner QA');
  const supplied=await crypto.subtle.importKey('raw',new TextEncoder().encode(header.slice(7)),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const proof=await crypto.subtle.sign('HMAC',supplied,msg);
  return await crypto.subtle.verify('HMAC',key,proof,msg)?cfg:null;
}
async function ownerQa(request,env,fetcher){
  const cfg=await qaAuthorized(env,request);if(!cfg)return {error:'not_found'};
  const ip=ipAddress(request);if(!ip)return {error:'origin_denied'};
  const body=await readJson(request);
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['turnstileToken','consent'].includes(k))||body.consent!==true)return {error:'invalid_input'};
  const {data,turnstileToken}=validateLead({kind:'project',name:'DigiRise owner QA',email:env.QA_OWNER_EMAIL,message:'PRIVATE STAGING QA — owner-approved test; no email, deal or marketing.',noticeVersion:NOTICE_VERSION,marketingConsent:false,turnstileToken:body.turnstileToken});
  const db=env.DB,secret=env.INTAKE_HMAC_KEY,now=Date.now();
  if(!qaConfig(env,now))return {error:'not_found'};
  const [requestHash,fingerprint,emailKey,tokenKey,ipKey]=await Promise.all([
    keyedHash(secret,'private-owner-qa',env.QA_OWNER_SECRET+'\0'+env.QA_OWNER_START+'\0'+data.email),
    keyedHash(secret,'lead-payload',JSON.stringify(data)),keyedHash(secret,'email',data.email),
    keyedHash(secret,'captcha',turnstileToken),keyedHash(secret,'intake-ip-window',`qa:${Math.floor(now/300000)}:${ip}`)
  ]);
  const requestKey='qa:'+requestHash;
  if(!await claimRate(db,ipKey,now,{ipLimit:3,globalLimit:500}))return {error:'rate_limited'};
  let accepted=await findAccepted(db,requestKey),newRecord=false;
  if(accepted&&accepted.request_fingerprint!==fingerprint)return {error:'conflict'};
  if(!accepted){
    const captchaError=await verifyCaptcha(env.TURNSTILE_SECRET,turnstileToken,cfg.hostname,ip,fetcher);
    if(captchaError)return {error:captchaError};
    if(!qaConfig(env,Date.now()))return {error:'not_found'};
    const id=crypto.randomUUID(),receipt=await persistLead(db,{id,reference:'DR-'+id,contactId:crypto.randomUUID(),emailKey,requestKey,fingerprint,tokenKey,data,estimate:null,createdAt:new Date(now).toISOString()});
    if(receipt.status==='conflict')return {error:'conflict'};if(receipt.status==='replay')return {error:'captcha_failed'};
    accepted={public_reference:receipt.reference};newRecord=receipt.newRecord;
  }
  const reference=accepted.public_reference;
  // Only the bound accepted QA receipt, at most one provider attempt. Regular intake,
  // delivery, other destinations and the ordinary notice flag remain completely off.
  const job=qaConfig(env,Date.now())?await leaseJob(db,'hubspot',Date.now(),{contactOnly:true,qaRequestKey:requestKey}):null;
  if(job){
    let result;
    try{
      const row=await db.prepare('SELECT public_reference,contact_id,payload_json,status,created_at FROM leads WHERE id=? AND request_key=?').bind(job.lead_id,requestKey).first();
      const current={jobId:job.id,leaseToken:job.lease_token,reference:row.public_reference,contactId:row.contact_id,data:JSON.parse(row.payload_json),status:row.status,createdAt:row.created_at};
      const permit=async candidate=>Boolean(qaConfig(env,Date.now()))&&candidate.reference===reference&&candidate.data.email===env.QA_OWNER_EMAIL&&candidate.data.marketingConsent===false&&await hubspotPermit(db,candidate,env.QA_OWNER_START,Date.now(),{qaRequestKey:requestKey});
      const adapter=hubspotContactAdapter({token:env.HUBSPOT_ACCESS_TOKEN},{fetcher,permit});
      result=await permit(current)?await reserveDaily(db,'hubspot',1,Date.now())||await adapter(current):{ok:false,code:'manual_review'};
    }catch{result={ok:false,code:'unavailable'};}
    // A QA receipt must never become a future sales job, even on rollback to an older
    // scheduler. Terminal dead is intentional, with a distinct verified partial outcome.
    const verified=result?.ok===true&&result.partial==='contact_only'&&/^hubspot:contact:[0-9]{1,32}$/.test(result.reference||'');
    await db.prepare("UPDATE integration_outbox SET status='dead',lease_token=NULL,lease_expires_at=NULL,last_outcome=?,provider_reference=? WHERE id=? AND status='leased' AND lease_token=? AND lead_id=(SELECT id FROM leads WHERE request_key=?)").bind(verified?'contact_only':'manual_review',verified?result.reference:null,job.id,job.lease_token,requestKey).run();
  }
  const outcome=await db.prepare("SELECT status,last_outcome,provider_reference FROM integration_outbox WHERE id=? AND destination='hubspot'").bind(reference.slice(3)+':1:hubspot').first();
  const verified=outcome?.status==='dead'&&outcome.last_outcome==='contact_only'&&/^hubspot:contact:[0-9]{1,32}$/.test(outcome.provider_reference||'');
  return {status:newRecord?201:200,body:{reference,status:'accepted',crm:verified?'contact_verified':'pending_review'}};
}
export function usable(env) {return env.INTAKE_ENABLED==='true'&&Boolean(env.DB)&&typeof env.TURNSTILE_SECRET==='string'&&env.TURNSTILE_SECRET.length>0&&typeof env.INTAKE_HMAC_KEY==='string'&&env.INTAKE_HMAC_KEY.length>=32&&allowedOrigins(env).size>0;}
export async function handle(request,env,{fetcher=fetch,logger=console}={}) {
  const requestId=crypto.randomUUID();const url=new URL(request.url);let origin;
  function error(code,extra){return response(requestId,{error:code,requestId},errors[code]||500,origin,extra)}
  try {
    if(url.protocol!=='https:')return error('origin_denied');
    if(url.search||url.hash)return error('invalid_input');
    if(url.pathname===QA){const result=await ownerQa(request,env,fetcher);return result.error?error(result.error):response(requestId,result.body,result.status);}
    if(url.pathname===PRIVACY_PATH){
      const result=await handlePrivacy(request,env);
      return result.error?error(result.error,result.headers):response(requestId,result.body,result.status);
    }
    if([INTERNAL_STOP_PATH,BREVO_STOP_PATH,BREVO_REPLY_PATH].includes(url.pathname)){
      const result=await handleFollowupStop(request,env,url.pathname);
      return result.error?error(result.error,result.headers):response(requestId,result.body,result.status);
    }
    if(url.pathname===CALENDAR_PATH||url.pathname===TALLY_PATH){
      const result=await handleWebhook(request,env,url.pathname);
      return result.error?error(result.error,result.headers):response(requestId,result.body,result.status);
    }
    if(url.pathname===HEALTH&&request.method==='GET') {
      // Minimal health probe: no identifiers, configuration fields or records. DB readiness is part of health, no secret values returned.
      if(!usable(env))return error('unavailable');
      const row=await env.DB.prepare("SELECT COUNT(*) AS ready FROM sqlite_master WHERE type='table' AND name IN ('leads','calendar_webhook_events','calendar_reschedule_links','integration_outbox','provider_daily_quota','followup_jobs','followup_suppressions')").first();
      return row?.ready===7?response(requestId,{status:'ready'},200):error('unavailable');
    }
    if(url.pathname!==LEADS)return error('not_found');
    const suppliedOrigin=request.headers.get('Origin');
    if(!suppliedOrigin||!allowedOrigins(env).has(suppliedOrigin))return error('origin_denied');
    origin=suppliedOrigin;
    if(request.method==='OPTIONS') {
      if(request.headers.get('Access-Control-Request-Method')!=='POST')return error('method_not_allowed',{Allow:'POST, OPTIONS'});
      const names=(request.headers.get('Access-Control-Request-Headers')||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
      if(names.some(x=>!['content-type','idempotency-key'].includes(x)))return error('origin_denied');
      return response(requestId,null,204,origin,{'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Idempotency-Key','Access-Control-Max-Age':'300'});
    }
    if(request.method!=='POST')return error('method_not_allowed',{Allow:'POST, OPTIONS'});
    if(!usable(env))return error('unavailable');
    const ip=ipAddress(request);if(!ip)return error('origin_denied');
    const idempotency=request.headers.get('Idempotency-Key');
    if(!idempotency||!/^[A-Za-z0-9_-]{22,128}$/.test(idempotency))return error('invalid_input');
    const raw=await readJson(request);
    // This limited production rollout admits only the fields disclosed by the live audit form.
    if(env.PUBLIC_AUDIT_ONLY==='true'){
      const fields=['kind','name','email','message','marketingConsent','noticeVersion','turnstileToken'];
      if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==fields.length||fields.some(k=>!Object.hasOwn(raw,k))||raw.kind!=='audit'||raw.marketingConsent!==false||typeof raw.message!=='string'||!raw.message.trim())return error('invalid_input');
    }
    const {data,turnstileToken}=validateLead(raw);
    const now=Date.now(), db=env.DB, secret=env.INTAKE_HMAC_KEY;
    const [ipKey,requestKey,fingerprint,emailKey,tokenKey]=await Promise.all([
      keyedHash(secret,'intake-ip-window',`${Math.floor(now/300000)}:${ip}`),keyedHash(secret,'request-key',idempotency),keyedHash(secret,'lead-payload',JSON.stringify(data)),keyedHash(secret,'email',data.email),keyedHash(secret,'captcha',turnstileToken),
    ]);
    if(!await claimRate(db,ipKey,now))return error('rate_limited',{'Retry-After':'300'});
    // A prior accepted request can be safely replayed with same unguessable key + payload; do not ask Siteverify to redeem used challenge again.
    const existing=await findAccepted(db,requestKey);
    if(existing){if(existing.request_fingerprint!==fingerprint)return error('conflict');return response(requestId,{reference:existing.public_reference,status:'accepted'},200,origin);}
    const captchaError=await verifyCaptcha(env.TURNSTILE_SECRET,turnstileToken,new URL(origin).hostname,ip,fetcher);
    if(captchaError)return error(captchaError);
    const id=crypto.randomUUID();
    const receipt=await persistLead(db,{id,reference:`DR-${id}`,contactId:crypto.randomUUID(),emailKey,requestKey,fingerprint,tokenKey,data,estimate:estimate(data),createdAt:new Date(now).toISOString()});
    if(receipt.status==='conflict')return error('conflict');
    if(receipt.status==='replay')return error('captcha_failed');
    return response(requestId,{reference:receipt.reference,status:'accepted'},receipt.newRecord?201:200,origin);
  } catch(e) {
    if(e instanceof InvalidInput)return error('invalid_input');
    // Never emit exception messages, request URLs/payloads, IPs, email addresses, CAPTCHA, secrets, or record contents.
    logger.warn(JSON.stringify({event:'intake_failed',requestId,code:'unavailable'}));
    return error('unavailable');
  }
}
export default {
  fetch(request,env){return handle(request,env)},
  async scheduled(_controller,env){
    // No verified provider bindings means jobs stay pending, never fabricate sync.
    if(env.INTAKE_ENABLED!=='true'||!env.DB)return;
    await env.DB.prepare('DELETE FROM intake_rate WHERE bucket IN (SELECT bucket FROM intake_rate WHERE expires_at < ? LIMIT 200)').bind(Date.now()-86_400_000).run();
    // Planning/expiry only. Deliberately not invoking any follow-up provider egress.
    if(env.FOLLOWUP_PLAN_ENABLED==='true'){await planFollowups(env.DB,Date.now(),env.FOLLOWUP_ELIGIBLE_FROM);await expireFollowups(env.DB);}
    if(env.OUTBOX_ENABLED==='true'){
      await env.DB.prepare('DELETE FROM provider_daily_quota WHERE bucket IN (SELECT bucket FROM provider_daily_quota WHERE expires_at < ? LIMIT 100)').bind(Date.now()-86_400_000).run();
      await sweepOutbox(env.DB,createProviderAdapters(env));
    }
  }
};
