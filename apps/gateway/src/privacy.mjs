// Owner-controlled review ledger only; no personal data disclosure, retention timer or deletion.
import {rawJSON,parseJSON} from './webhooks.mjs';
import {keyedHash} from './store.mjs';
export const PRIVACY_PATH='/api/v1/internal/privacy/review';
const encoder=new TextEncoder();
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const tag=/^[A-Za-z0-9_.:-]{16,128}$/;
const kinds=['access','correction','erasure','suppression'];
const targets=['canonical','hubspot','sheets','portal','brevo','calendar','tally','backups'];
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const isSecret=x=>typeof x==='string'&&x.length>=32&&x.length<=4096;
const err=error=>({error});
const good=(status,body)=>({status,body});
async function authenticate(outer,key,now){
  if(!exact(outer,['version','timestamp','payload','signature'])||outer.version!==1||!Number.isSafeInteger(outer.timestamp)||Math.abs(now/1000-outer.timestamp)>300||typeof outer.payload!=='string'||!(/^[A-Za-z0-9_-]{16,4096}$/.test(outer.payload))||typeof outer.signature!=='string'||!(/^[0-9a-f]{64}$/.test(outer.signature)))return null;
  const k=await crypto.subtle.importKey('raw',encoder.encode(key),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  const signature=Uint8Array.from(outer.signature.match(/../g),x=>parseInt(x,16));
  // Dedicated, domain-separated owner review signature. Never reuse another relay credential.
  if(!await crypto.subtle.verify('HMAC',k,signature,encoder.encode('DR-PRIVACY-V1\n'+outer.timestamp+'\n'+outer.payload)))return null;
  try{return parseJSON(Uint8Array.from(atob(outer.payload.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0)))}catch{return null}
}
async function status(db,id){
  const r=await db.prepare('SELECT kind,created_at FROM privacy_requests WHERE id=?').bind(id).first();
  if(!r)return err('not_found');
  const result=await db.prepare('SELECT target,status FROM privacy_review_targets WHERE request_id=? ORDER BY target').bind(id).all();
  return good(200,{requestId:id,kind:r.kind,createdAt:r.created_at,status:'review_ledger',targets:result.results.map(x=>({target:x.target,status:x.status}))});
}
export async function handlePrivacy(request,env,{clock=Date.now}={}){
  if(request.method!=='POST')return {...err('method_not_allowed'),headers:{Allow:'POST'}};
  if(env.PRIVACY_REVIEW_ENABLED!=='true'||!env.DB||!isSecret(env.DR_PRIVACY_REVIEW_SECRET)||!isSecret(env.INTAKE_HMAC_KEY)||env.DR_PRIVACY_REVIEW_SECRET===env.INTAKE_HMAC_KEY)return err('unavailable');
  try{
    const now=clock(), p=await authenticate(parseJSON(await rawJSON(request)),env.DR_PRIVACY_REVIEW_SECRET,now);
    if(!p)return err('signature_invalid');
    const db=env.DB, key=env.INTAKE_HMAC_KEY;
    if(typeof p.requestId!=='string'||!uuid.test(p.requestId))return err('invalid_input');
    if(p.action==='status'){
      if(!exact(p,['action','requestId']))return err('invalid_input');
      return status(db,p.requestId);
    }
    if(p.action==='register'){
      if(!exact(p,['action','requestId','reference','kind','verificationId','policyId'])||typeof p.reference!=='string'||!p.reference.startsWith('DR-')||!uuid.test(p.reference.slice(3))||!kinds.includes(p.kind)||typeof p.verificationId!=='string'||!tag.test(p.verificationId)||typeof p.policyId!=='string'||!tag.test(p.policyId))return err('invalid_input');
      const lead=await db.prepare('SELECT id,contact_id FROM leads WHERE public_reference=?').bind(p.reference).first();
      if(!lead)return err('not_found');
      const [verification,policy,fingerprint]=await Promise.all([keyedHash(key,'privacy-verification',p.verificationId),keyedHash(key,'privacy-policy',p.policyId),keyedHash(key,'privacy-request',JSON.stringify([p.reference,p.kind,p.verificationId,p.policyId]))]);
      const insert=await db.prepare('INSERT INTO privacy_requests(id,contact_id,lead_id,kind,verification_key,policy_key,fingerprint,created_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING RETURNING id').bind(p.requestId,lead.contact_id,lead.id,p.kind,verification,policy,fingerprint,new Date(now).toISOString()).first();
      const row=await db.prepare('SELECT fingerprint FROM privacy_requests WHERE id=?').bind(p.requestId).first();
      if(row?.fingerprint!==fingerprint)return err('conflict');
      return good(insert?.id===p.requestId?201:200,{requestId:p.requestId,status:'review_registered'});
    }
    if(p.action==='record'){
      if(!exact(p,['action','requestId','eventId','target','disposition','evidenceId'])||typeof p.eventId!=='string'||!tag.test(p.eventId)||!targets.includes(p.target)||!['owner_attested','lawful_hold'].includes(p.disposition)||typeof p.evidenceId!=='string'||!tag.test(p.evidenceId))return err('invalid_input');
      if(!await db.prepare('SELECT id FROM privacy_requests WHERE id=?').bind(p.requestId).first())return err('not_found');
      const [eventKey,evidence,fingerprint]=await Promise.all([keyedHash(key,'privacy-event',p.eventId),keyedHash(key,'privacy-evidence',p.evidenceId),keyedHash(key,'privacy-disposition',JSON.stringify([p.requestId,p.target,p.disposition,p.evidenceId]))]);
      await db.prepare('INSERT INTO privacy_review_events(event_key,request_id,target,disposition,evidence_key,fingerprint,occurred_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(event_key) DO NOTHING').bind(eventKey,p.requestId,p.target,p.disposition,evidence,fingerprint,new Date(now).toISOString()).run();
      if((await db.prepare('SELECT fingerprint FROM privacy_review_events WHERE event_key=?').bind(eventKey).first())?.fingerprint!==fingerprint)return err('conflict');
      return good(200,{requestId:p.requestId,status:'review_recorded'});
    }
    return err('invalid_input');
  }catch(e){return err(e?.name==='InvalidInput'||e?.message==='invalid_input'?'invalid_input':'unavailable')}
}
