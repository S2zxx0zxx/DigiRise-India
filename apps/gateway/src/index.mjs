import {ACTION, InvalidInput, readJson, validateLead, estimate} from './contract.mjs';
import {keyedHash, findAccepted, claimRate, persistLead} from './store.mjs';
import {sweepOutbox} from './outbox.mjs';
import {createProviderAdapters} from './providers.mjs';
import {CALENDAR_PATH,TALLY_PATH,handleWebhook} from './webhooks.mjs';
import {INTERNAL_STOP_PATH,BREVO_STOP_PATH,BREVO_REPLY_PATH,handleFollowupStop} from './followup-stop.mjs';
import {planFollowups,expireFollowups} from './followup.mjs';
import {PRIVACY_PATH,handlePrivacy} from './privacy.mjs';

const LEADS='/api/v1/leads';
const HEALTH='/api/v1/health';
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
export function usable(env) {return env.INTAKE_ENABLED==='true'&&Boolean(env.DB)&&typeof env.TURNSTILE_SECRET==='string'&&env.TURNSTILE_SECRET.length>0&&typeof env.INTAKE_HMAC_KEY==='string'&&env.INTAKE_HMAC_KEY.length>=32&&allowedOrigins(env).size>0;}
export async function handle(request,env,{fetcher=fetch,logger=console}={}) {
  const requestId=crypto.randomUUID();const url=new URL(request.url);let origin;
  function error(code,extra){return response(requestId,{error:code,requestId},errors[code]||500,origin,extra)}
  try {
    if(url.protocol!=='https:')return error('origin_denied');
    if(url.search||url.hash)return error('invalid_input');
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
    const {data,turnstileToken}=validateLead(await readJson(request));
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
