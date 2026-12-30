// Opt-in known-contact planning, monotone suppression and fenced bounded queue.
// The scheduled Worker may plan/expire only. No live follow-up dispatcher is wired.
import {keyedHash} from './store.mjs';
import {brevoAdapter,reserveDaily} from './providers.mjs';
const DAY=86_400_000,LEASE=120_000,MAX_ATTEMPTS=5;
const emailRx=/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u;
const approvedKinds="('project','contact','audit','plan','cart','quotation','consultation')";
function validIso(s){const date=new Date(s);return typeof s==='string'&&s.length===24&&Number.isFinite(date.getTime())&&date.toISOString()===s}
const terminalReason=['reply','optout','rejected','converted','closed','consent_not_renewed','bounce','spam','blocked'];
const fail=code=>({ok:false,code});
export async function planFollowups(db,now,approvedSince){
  if(!validIso(approvedSince)||Date.parse(approvedSince)>now)return 0;
  const cutoff=new Date(Math.max(now-DAY,Date.parse(approvedSince))).toISOString();
  const observed=new Date(now).toISOString();
  // Only a recent, latest canonical, explicitly opted-in lead may enroll. Never mine
  // anonymous cart/analytics events or backfill old contact history. One sequence/contact.
  const result=await db.prepare(`INSERT INTO followup_enrollments(contact_id,lead_id,consent_at,notice_version,created_at)
    SELECT l.contact_id,l.id,c.accepted_at,c.notice_version,? FROM leads l JOIN lead_consent c ON c.lead_id=l.id
    WHERE l.kind IN ${approvedKinds} AND l.status IN ('new','qualified') AND c.marketing=1 AND json_extract(l.payload_json,'$.marketingConsent')=1 AND c.notice_version='DR-LEADS-001'
    AND l.created_at>=? AND l.created_at<=? AND c.accepted_at>=? AND c.accepted_at<=?
    AND NOT EXISTS(SELECT 1 FROM followup_enrollments e WHERE e.contact_id=l.contact_id)
    AND NOT EXISTS(SELECT 1 FROM followup_suppressions s WHERE s.contact_id=l.contact_id)
    AND NOT EXISTS(SELECT 1 FROM leads newer LEFT JOIN lead_consent nc ON nc.lead_id=newer.id WHERE newer.contact_id=l.contact_id AND (newer.created_at>l.created_at OR (newer.created_at=l.created_at AND (newer.id>l.id OR nc.marketing<>1 OR nc.marketing IS NULL))))
    ORDER BY l.created_at,l.id LIMIT 20 ON CONFLICT(contact_id) DO NOTHING`).bind(now,cutoff,observed,cutoff,observed).run();
  return Number(result.meta?.changes||0);
}
export async function stopFollowup(db,{eventKey,contactId,reason,source,occurredAt,registeredAt,fingerprint}){
  if(!terminalReason.includes(reason)||!['internal','brevo_event','brevo_reply','local_state'].includes(source)||!validIso(occurredAt)||!validIso(registeredAt))throw new Error('invalid_stop');
  const rows=await db.batch([
    db.prepare('INSERT INTO followup_stop_events(event_key,contact_id,reason,source,occurred_at,registered_at,fingerprint) VALUES(?,?,?,?,?,?,?) ON CONFLICT(event_key) DO NOTHING').bind(eventKey,contactId,reason,source,occurredAt,registeredAt,fingerprint),
    db.prepare('SELECT fingerprint FROM followup_stop_events WHERE event_key=?').bind(eventKey)
  ]);
  if(rows.length!==2||rows.some(x=>!x.success)||!rows[1].results?.[0])throw new Error('stop_storage');
  return rows[1].results[0].fingerprint===fingerprint;
}
const eligibility=`EXISTS(SELECT 1 FROM followup_enrollments e JOIN leads l ON l.id=e.lead_id JOIN lead_consent c ON c.lead_id=l.id
  WHERE e.lead_id=followup_jobs.lead_id AND e.state='active' AND l.status IN ('new','qualified') AND c.marketing=1 AND json_extract(l.payload_json,'$.marketingConsent')=1 AND c.notice_version='DR-LEADS-001'
  AND NOT EXISTS(SELECT 1 FROM followup_suppressions s WHERE s.contact_id=e.contact_id)
  AND EXISTS(SELECT 1 FROM integration_outbox ack WHERE ack.lead_id=l.id AND ack.destination='customer_ack' AND ack.status='done' AND ack.provider_reference LIKE 'brevo:sha256:%')
  AND NOT EXISTS(SELECT 1 FROM followup_jobs previous WHERE previous.lead_id=followup_jobs.lead_id AND previous.step<followup_jobs.step AND previous.status<>'done'))`;
export async function expireFollowups(db,now=Date.now()){
  // Bounded expiration/dead-letter; never send stale or catch up missing earlier steps.
  return db.prepare(`UPDATE followup_jobs SET status='dead',lease_token=NULL,lease_expires_at=NULL,last_outcome='expired'
    WHERE id IN (SELECT id FROM followup_jobs WHERE (status='pending' AND (expires_at<=? OR attempt_count>=?)) OR (status='leased' AND lease_expires_at<=? AND (expires_at<=? OR attempt_count>=?)) ORDER BY expires_at,id LIMIT 100)`).bind(now,MAX_ATTEMPTS,now,now,MAX_ATTEMPTS).run();
}
export async function leaseFollowup(db,now=Date.now()){
  const leaseToken=crypto.randomUUID();
  const job=await db.prepare(`UPDATE followup_jobs SET status='leased',lease_token=?,lease_expires_at=?,attempt_count=attempt_count+1
    WHERE id=(SELECT id FROM followup_jobs WHERE expires_at>? AND due_at<=? AND next_retry_at<=? AND attempt_count<?
    AND (status='pending' OR (status='leased' AND lease_expires_at<=?)) AND ${eligibility}
    ORDER BY due_at,id LIMIT 1) RETURNING id,lead_id,step,attempt_count,lease_token,first_attempt_at`).bind(leaseToken,now+LEASE,now,now,now,MAX_ATTEMPTS,now).first();
  return job||null;
}
export async function fenceFollowup(db,job,payload,secret,now=Date.now()){
  const fingerprint=await keyedHash(secret,'followup-brevo-payload',JSON.stringify(payload));
  const row=await db.prepare(`UPDATE followup_jobs SET first_attempt_at=COALESCE(first_attempt_at,?),request_fingerprint=COALESCE(request_fingerprint,?)
    WHERE id=? AND status='leased' AND lease_token=? AND lease_expires_at>? AND expires_at>? AND (request_fingerprint IS NULL OR request_fingerprint=?)
    AND ${eligibility} RETURNING first_attempt_at`).bind(now,fingerprint,job.jobId,job.leaseToken,now,now,fingerprint).first();
  return row?.first_attempt_at;
}
export async function settleFollowup(db,job,result,now=Date.now()){
  if(result?.ok===true&&typeof result.reference==='string'&&/^brevo:sha256:[0-9a-f]{64}$/.test(result.reference)){
    // If a provider accepted an already-in-flight dispatch after a stop, preserve
    // its actual acknowledgment without reviving the stopped sequence.
    return db.prepare(`UPDATE followup_jobs SET status=CASE WHEN status='stopped' THEN 'stopped' ELSE 'done' END,lease_token=NULL,lease_expires_at=NULL,stopped_lease_token=NULL,completed_at=?,provider_reference=?,last_outcome=CASE WHEN status='stopped' THEN 'accepted_after_stop' ELSE 'acknowledged' END WHERE id=? AND ((status='leased' AND lease_token=?) OR (status='stopped' AND stopped_lease_token=?)) AND completed_at IS NULL`).bind(now,result.reference,job.id,job.lease_token,job.lease_token).run();
  }
  const reason=['quota','unavailable','invalid_response','permanent','timeout','manual_review'].includes(result?.code)?result.code:'invalid_response';
  const dead=['manual_review','permanent'].includes(reason)||job.attempt_count>=MAX_ATTEMPTS;
  const base=Math.min(3_600_000,60_000*2**Math.max(0,job.attempt_count-1)),jitter=crypto.getRandomValues(new Uint32Array(1))[0]%15_000;
  const defer=Number.isFinite(result?.retryAfterMs)?Math.min(DAY,Math.max(0,result.retryAfterMs)):0;
  return db.prepare("UPDATE followup_jobs SET status=?,lease_token=NULL,lease_expires_at=NULL,last_outcome=?,next_retry_at=? WHERE id=? AND status='leased' AND lease_token=?").bind(dead?'dead':'pending',reason,now+Math.max(base+jitter,defer),job.id,job.lease_token).run();
}
const positiveInteger=(value,max)=>typeof value==='string'&&/^\d+$/.test(value)&&Number.isSafeInteger(Number(value))&&Number(value)>0&&Number(value)<=max?Number(value):null;
// Intentionally not called by the Worker scheduler. Future approved activation
// requires provider verified replies, unsubscribe, template and quota on actual accounts.
export function createFollowupProvider(env,{fetcher=fetch,clock=Date.now}={}){
  const cap=positiveInteger(env.BREVO_DAILY_ATTEMPTS,200),templateId=positiveInteger(env.BREVO_FOLLOWUP_TEMPLATE_ID,1_000_000_000);
  if(env.FOLLOWUP_EGRESS_ENABLED!=='true'||env.FOLLOWUP_STOP_FEED_VERIFIED!=='true'||env.FOLLOWUP_TEMPLATE_VERIFIED!=='true'||env.FOLLOWUP_STOP_RELAY_ENABLED!=='true'||env.BREVO_STOP_WEBHOOK_ENABLED!=='true'||env.BREVO_REPLY_WEBHOOK_ENABLED!=='true'||env.BREVO_ENABLED!=='true'||env.OUTBOX_ENABLED!=='true'||!env.DB||!cap||!templateId||typeof env.DR_FOLLOWUP_STOP_RELAY_SECRET!=='string'||env.DR_FOLLOWUP_STOP_RELAY_SECRET.length<32||typeof env.BREVO_STOP_WEBHOOK_TOKEN!=='string'||env.BREVO_STOP_WEBHOOK_TOKEN.length<32||typeof env.BREVO_REPLY_WEBHOOK_TOKEN!=='string'||env.BREVO_REPLY_WEBHOOK_TOKEN.length<32||!/^\d{1,16}$/.test(env.BREVO_STOP_WEBHOOK_ID||'')||typeof env.BREVO_API_KEY!=='string'||env.BREVO_API_KEY.length<12||typeof env.INTAKE_HMAC_KEY!=='string'||env.INTAKE_HMAC_KEY.length<32||!emailRx.test(env.BREVO_FOLLOWUP_REPLY_TO||''))return null;
  const adapter=brevoAdapter({destination:'followup',token:env.BREVO_API_KEY,templateId,replyTo:env.BREVO_FOLLOWUP_REPLY_TO},{fetcher,clock,fence:(job,payload)=>fenceFollowup(env.DB,job,payload,env.INTAKE_HMAC_KEY,clock())});
  return async job=>{const blocked=await reserveDaily(env.DB,'brevo',cap,clock());return blocked||adapter(job)};
}
export async function dispatchOneFollowup(db,adapter,{clock=Date.now}={}){
  if(typeof adapter!=='function')return 0;
  await expireFollowups(db,clock());
  const leased=await leaseFollowup(db,clock());if(!leased)return 0;
  let result;
  try{
    const row=await db.prepare(`SELECT l.public_reference,l.contact_id,l.payload_json FROM followup_jobs JOIN leads l ON l.id=followup_jobs.lead_id
      WHERE followup_jobs.id=? AND followup_jobs.status='leased' AND followup_jobs.lease_token=? AND ${eligibility}`).bind(leased.id,leased.lease_token).first();
    if(!row)result=fail('manual_review');
    else result=await adapter({jobId:leased.id,reference:row.public_reference,contactId:row.contact_id,data:JSON.parse(row.payload_json),step:leased.step,leaseToken:leased.lease_token});
  }catch{result=fail('unavailable')}
  await settleFollowup(db,leased,result,clock());return 1;
}
