const text = new TextEncoder();
export async function keyedHash(secret, purpose, value) {
  const key=await crypto.subtle.importKey('raw',text.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const bytes=await crypto.subtle.sign('HMAC',key,text.encode(`${purpose}\0${value}`));
  return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function findAccepted(db, key) {
  return db.prepare('SELECT public_reference,request_fingerprint FROM leads WHERE request_key=?').bind(key).first();
}
export async function claimRate(db,ipKey,now,{ipLimit=10,globalLimit=500}={}) {
  const interval=300_000, day=86_400_000;
  const globalKey=`global:${Math.floor(now/day)}`;
  const ipBucket=`ip:${Math.floor(now/interval)}:${ipKey}`;
  // When the global ceiling is already reached do not create arbitrary new IP buckets.
  // Limit writes past each ceiling instead of performing no-op updates indefinitely.
  const globalRow=await db.prepare('SELECT hits FROM intake_rate WHERE bucket=?').bind(globalKey).first();
  if(globalRow&&globalRow.hits>=globalLimit)return false;
  const upsert='INSERT INTO intake_rate(bucket,hits,expires_at) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE intake_rate.hits<? RETURNING hits';
  const ipRow=await db.prepare(upsert).bind(ipBucket,Math.floor(now/interval)*interval+interval,ipLimit).first();
  if(!ipRow)return false;
  if(!Number.isInteger(ipRow.hits))throw new Error('rate_unavailable');
  const accepted=await db.prepare(upsert).bind(globalKey,Math.floor(now/day)*day+day,globalLimit).first();
  if(!accepted)return false;
  if(!Number.isInteger(accepted.hits))throw new Error('rate_unavailable');
  return true;
}
export async function persistLead(db, entry) {
  const {id,reference,contactId,emailKey,requestKey,fingerprint,tokenKey,data,estimate,createdAt,source='native'}=entry;
  // All statements execute in one D1 transaction. Conditional contact insertion avoids orphan contacts on concurrent conflicting retries.
  if(!['native','tally'].includes(source))throw new Error('invalid_intake_source');
  const absent='NOT EXISTS(SELECT 1 FROM leads WHERE request_key=? OR turnstile_key=?)';
  const qa=/^qa:[a-f0-9]{64}$/.test(requestKey);
  const result=await db.batch([
    db.prepare(`INSERT INTO contacts (id,email_key,email,name,created_at) SELECT ?,?,?,?,? WHERE ${absent} ON CONFLICT(email_key) DO NOTHING`).bind(contactId,emailKey,data.email,data.name,createdAt,requestKey,tokenKey),
    db.prepare(`INSERT INTO leads (id,public_reference,contact_id,kind,request_key,request_fingerprint,turnstile_key,payload_json,estimate_json,created_at,intake_source) SELECT ?,?,id,?,?,?,?,?,?,?,? FROM contacts WHERE email_key=? AND ${absent} ON CONFLICT(request_key) DO NOTHING`).bind(id,reference,data.kind,requestKey,fingerprint,tokenKey,JSON.stringify(data),estimate?JSON.stringify(estimate):null,createdAt,source,emailKey,requestKey,tokenKey),
    db.prepare('SELECT public_reference,request_fingerprint FROM leads WHERE request_key=?').bind(requestKey),
    ...(qa?[
      db.prepare("UPDATE integration_outbox SET status='dead',last_outcome='manual_review' WHERE lead_id=(SELECT id FROM leads WHERE request_key=?) AND destination<>'hubspot' AND status='pending'").bind(requestKey),
      db.prepare("UPDATE lead_audit SET actor='private_owner_qa' WHERE lead_id=(SELECT id FROM leads WHERE request_key=?) AND action='accepted'").bind(requestKey)
    ]:[])
  ]);
  if(result.length!==(qa?5:3)||result.some(x=>!x.success))throw new Error('storage_failed');
  const row=result[2].results?.[0];
  if(!row){if(result[1].meta?.changes===0)return {status:'replay'};throw new Error('storage_uncertain')}
  if(row.request_fingerprint!==fingerprint)return {status:'conflict'};
  return {status:'accepted',reference:row.public_reference,newRecord:row.public_reference===reference};
}
