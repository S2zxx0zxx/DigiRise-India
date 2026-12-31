// Server-only dispatch contract; adapters must use job.id as provider idempotency/upsert key
// and acknowledge only an authoritative provider response. No unverified network adapter is enabled.
const destinations=['hubspot','sheets','founder_alert','customer_ack','portal'];
const MAX_ATTEMPTS=8, LEASE_MS=120_000;
const acceptedRef=/^[A-Za-z0-9_:.\/-]{1,240}$/;
export async function leaseJob(db,destination,now=Date.now(),{contactOnly=false,qaRequestKey=null}={}) {
  if(!destinations.includes(destination)||qaRequestKey!==null&&(!contactOnly||destination!=='hubspot'||!/^qa:[a-f0-9]{64}$/.test(qaRequestKey)))throw new Error('invalid_destination');
  const token=crypto.randomUUID();
  const row=await db.prepare(`UPDATE integration_outbox SET status='leased',lease_token=?,lease_expires_at=?,attempt_count=attempt_count+1 WHERE id=(SELECT id FROM integration_outbox WHERE destination=? AND ((? IS NULL AND NOT EXISTS(SELECT 1 FROM leads l WHERE l.id=integration_outbox.lead_id AND l.request_key LIKE 'qa:%')) OR (? IS NOT NULL AND lead_id=(SELECT id FROM leads WHERE request_key=?))) AND (? IS NULL OR attempt_count=0) AND attempt_count<CASE WHEN destination='hubspot' AND provider_reference LIKE 'hubspot:contact:%' THEN ? ELSE ? END AND (?=0 OR COALESCE(provider_reference,'') NOT LIKE 'hubspot:contact:%') AND ((status='pending' AND next_retry_at<=?) OR (status='leased' AND lease_expires_at<=?)) ORDER BY next_retry_at,id LIMIT 1) RETURNING id,lead_id,entity_version,destination,attempt_count,lease_token,first_attempt_at,provider_reference`).bind(token,now+LEASE_MS,destination,qaRequestKey,qaRequestKey,qaRequestKey,qaRequestKey,MAX_ATTEMPTS*2,MAX_ATTEMPTS,Number(contactOnly),now,now).first();
  return row||null;
}
export async function settleJob(db,job,result,now=Date.now()) {
  // A contact-only response is a truthful partial projection; keep the original
  // deal job pending without repeatedly leasing it in contact-only mode.
  if(result?.partial==='contact_only'){
    if(job.destination==='hubspot'&&result.ok===true&&/^hubspot:contact:[0-9]{1,32}$/.test(result.reference||'')){
      return db.prepare("UPDATE integration_outbox SET status='pending',lease_token=NULL,lease_expires_at=NULL,last_outcome='contact_only',provider_reference=?,next_retry_at=? WHERE id=? AND status='leased' AND lease_token=? AND lease_expires_at>?").bind(result.reference,now,job.id,job.lease_token,now).run();
    }
    result={ok:false,code:'invalid_response'};
  }
  if(result?.ok===true&&typeof result.reference==='string'&&acceptedRef.test(result.reference)&&!(job.destination==='hubspot'&&result.reference.startsWith('hubspot:contact:'))) {
    return db.prepare("UPDATE integration_outbox SET status='done',lease_token=NULL,lease_expires_at=NULL,last_outcome='acknowledged',completed_at=?,provider_reference=? WHERE id=? AND status='leased' AND lease_token=?").bind(now,result.reference,job.id,job.lease_token).run();
  }
  let reason=['quota','unavailable','invalid_response','permanent','timeout','manual_review'].includes(result?.code)?result.code:'invalid_response';
  const dead=reason==='permanent'||reason==='manual_review'||job.attempt_count>=(job.destination==='hubspot'&&/^hubspot:contact:[0-9]{1,32}$/.test(job.provider_reference||'')?MAX_ATTEMPTS*2:MAX_ATTEMPTS);
  const base=Math.min(3_600_000,60_000*2**Math.max(0,job.attempt_count-1));
  const jitter=crypto.getRandomValues(new Uint32Array(1))[0]%15_000;
  let retryAfter=Number.isFinite(result?.retryAfterMs)?Math.min(86_400_000,Math.max(0,result.retryAfterMs)):0;
  return db.prepare("UPDATE integration_outbox SET status=?,next_retry_at=?,lease_token=NULL,lease_expires_at=NULL,last_outcome=? WHERE id=? AND status='leased' AND lease_token=?").bind(dead?'dead':'pending',now+Math.max(base+jitter,retryAfter),reason,job.id,job.lease_token).run();
}
export async function sweepOutbox(db,adapters,now=Date.now()) {
  // A process failure on the last attempt must remain a visible failed job rather than indefinitely leased.
  await db.prepare("UPDATE integration_outbox SET status='dead',lease_token=NULL,lease_expires_at=NULL,last_outcome='timeout' WHERE status='leased' AND lease_expires_at<=? AND attempt_count>=CASE WHEN destination='hubspot' AND provider_reference LIKE 'hubspot:contact:%' THEN ? ELSE ? END").bind(now,MAX_ATTEMPTS*2,MAX_ATTEMPTS).run();
  let processed=0;
  // Bound each invocation to 5 jobs, one per destination. Destinations lacking explicitly configured adapters remain pending.
  for(const destination of destinations) {
    const adapter=adapters[destination]; if(typeof adapter!=='function')continue;
    const job=await leaseJob(db,destination,now,{contactOnly:destination==='hubspot'&&adapter.contactOnly===true});if(!job)continue;
    let result;
    try {
      const row=await db.prepare('SELECT public_reference, contact_id, payload_json, estimate_json, status, version, created_at FROM leads WHERE id=?').bind(job.lead_id).first();
      if(!row||row.version!==job.entity_version) result={ok:false,code:'permanent'};
      else result=await adapter({jobId:job.id,leaseToken:job.lease_token,firstAttemptAt:job.first_attempt_at,attemptCount:job.attempt_count,providerReference:job.provider_reference,reference:row.public_reference,contactId:row.contact_id,data:JSON.parse(row.payload_json),estimate:row.estimate_json?JSON.parse(row.estimate_json):null,status:row.status,createdAt:row.created_at});
    }catch{result={ok:false,code:'unavailable'}}
    await settleJob(db,job,result,Date.now());processed++;
  }
  return processed;
}
