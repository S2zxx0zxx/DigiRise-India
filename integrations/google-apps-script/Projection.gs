const DR_HEADERS = {"Leads":["lead_id","contact_id","company_id","submitted_at_utc","inquiry_type","service_id","plan_id","budget_minor","currency","priority","score","status","source","medium","campaign","consent_version","marketing_opt_in","consent_at_utc","updated_at_utc","version"],"Contacts":["contact_id","normalized_email","name","phone","company_id","created_at_utc","marketing_opt_in","suppressed","status","updated_at_utc","version"],"Packages":["interest_id","lead_id","plan_id","catalog_version","tenure_months","estimated_minor","currency","submitted_at_utc","version"],"Carts":["cart_id","lead_id","catalog_version","monthly_minor","project_minor","currency","item_ids","submitted_at_utc","version"],"Automation Logs":["event_id","entity_id","entity_version","destination","status","retry_count","next_retry_at_utc","last_outcome_code","redacted_error","completed_at_utc"]};
const DR_KINDS = ['project','contact','audit','plan','cart','quotation','consultation','partner','feedback'];
const DR_STATES = ['new','qualified','closed','cancelled'];
const DR_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DR_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const DR_MAX_ROWS = 10000;
const DR_ALLOWED_DATA = ['kind','name','email','phone','planId','tenure','serviceIds','marketingConsent','noticeVersion'];
function drError(code) { const e = new Error(code); e.drCode=code; throw e; }
function drIsObject(v) { return v!==null && typeof v==='object'&&!Array.isArray(v); }
function drKeys(v, allowed) { return drIsObject(v)&&Object.keys(v).every(k=>allowed.includes(k)); }
function drText(v,max) { return typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v); }
function drHex(v) {
  if (!v||v.length!==32) drError('AUTH_UNAVAILABLE');
  return Array.from(v).map(b=>(b&255).toString(16).padStart(2,'0')).join('');
}
function drEqual(a,b) {
  if(typeof a!=='string'||typeof b!=='string'||a.length!==64||b.length!==64)return false;
  let d=0;for(let i=0;i<64;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;
}
function drValidateEnvelope(raw,secret,now,utils) {
  if(typeof raw!=='string'||raw.length<20||raw.length>12000)drError('INVALID_REQUEST');
  if(typeof secret!=='string'||secret.length<32)drError('NOT_CONFIGURED');
  let env;try{env=JSON.parse(raw)}catch(_){drError('INVALID_REQUEST')}
  if(!drKeys(env,['version','timestamp','payload','signature'])||env.version!==1||!Number.isSafeInteger(env.timestamp)||
      Math.abs(now-env.timestamp)>300||typeof env.payload!=='string'||env.payload.length>9000||
      !/^[A-Za-z0-9_-]+$/.test(env.payload)||typeof env.signature!=='string'||!/^[0-9a-f]{64}$/.test(env.signature))drError('UNAUTHORIZED');
  const expected=drHex(utils.computeHmacSha256Signature(String(env.timestamp)+'\n'+env.payload,secret,utils.Charset.UTF_8));
  if(!drEqual(expected,env.signature))drError('UNAUTHORIZED');
  let p;try{p=JSON.parse(utils.newBlob(utils.base64DecodeWebSafe(env.payload)).getDataAsString('UTF-8'))}catch(_){drError('INVALID_PAYLOAD')}
  return drValidatePayload(p,now);
}
function drValidatePayload(p,now) {
  if(!drKeys(p,['jobId','reference','contactId','kind','data','estimate','status','createdAt'])||typeof p.reference!=='string'||
      !p.reference.startsWith('DR-')||!DR_UUID.test(p.reference.slice(3))||p.jobId!==p.reference.slice(3)+':1:sheets'||
      typeof p.contactId!=='string'||!DR_UUID.test(p.contactId)||!DR_KINDS.includes(p.kind)||!DR_STATES.includes(p.status)||
      p.estimate!==null||!drText(p.createdAt,35)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(p.createdAt)||
      !Number.isFinite(Date.parse(p.createdAt))||Date.parse(p.createdAt)>now*1000+300000)drError('INVALID_PAYLOAD');
  const d=p.data;
  if(!drKeys(d,DR_ALLOWED_DATA)||d.kind!==p.kind||!drText(d.name,120)||!drText(d.email,254)||
      d.email.toLowerCase()!==d.email||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)||
      typeof d.marketingConsent!=='boolean'||d.noticeVersion!=='DR-LEADS-001'||
      (d.phone!==undefined&&!drText(d.phone,32))||
      (d.planId!==undefined&&(typeof d.planId!=='string'||!DR_ID.test(d.planId)))||
      (d.tenure!==undefined&&![1,3,6,12].includes(d.tenure))||
      (d.serviceIds!==undefined&&(!Array.isArray(d.serviceIds)||d.serviceIds.length>60||new Set(d.serviceIds).size!==d.serviceIds.length||!d.serviceIds.every(x=>typeof x==='string'&&DR_ID.test(x)))))drError('INVALID_PAYLOAD');
  return p;
}
function drColumn(i) {
  let a='';while(i>0){i--;a=String.fromCharCode(65+i%26)+a;i=Math.floor(i/26);}return a;
}
function drRange(sheet,from,to) { return "'"+sheet+"'!"+from+':'+to; }
function drRow(headers, obj) { return headers.map(k=>obj[k]===undefined||obj[k]===null?'':obj[k]); }
function drHeaderOK(row,heads) { return Array.isArray(row)&&row.length===heads.length&&heads.every((h,i)=>row[i]===h); }
function drSlot(rows,key,max) {
  if(!Array.isArray(rows))drError('PROJECTION_SCHEMA_MISMATCH');
  let found=0,last=1;
  const seen=new Set();
  for(let i=0;i<rows.length;i++){
    const row=rows[i]||[],cell=row[0],hasData=row.some(x=>x!==undefined&&x!==null&&x!=='');
    if(!hasData)continue;last=i+2;
    if(typeof cell!=='string'||!cell||cell.trim()!==cell)drError('PROJECTION_ORPHAN_ROW');
    if(seen.has(cell))drError('DUPLICATE_PROJECTION_KEY');seen.add(cell);
    if(cell===key)found=i+2;
  }
  if(!found&&last>=max)drError('PROJECTION_CAPACITY_REVIEW');
  return {existing:found!==0,row:found||last+1};
}
function drSameLead(values,p) {
  return values[0]===p.reference&&values[1]===p.contactId&&values[3]===p.createdAt&&values[4]===p.kind&&Number(values[19])===1;
}
function drExistingContact(values,p) { return values[0]===p.contactId&&values[1]===p.data.email; }
function drProjectionRows(p,existingContact,nowIso) {
  const d=p.data, rows={};
  rows.Leads=drRow(DR_HEADERS.Leads,{lead_id:p.reference,contact_id:p.contactId,submitted_at_utc:p.createdAt,inquiry_type:p.kind,
    service_id:d.serviceIds&&d.serviceIds.length===1?d.serviceIds[0]:'',plan_id:d.planId,status:p.status,
    consent_version:d.noticeVersion,marketing_opt_in:d.marketingConsent,consent_at_utc:p.createdAt,updated_at_utc:p.createdAt,version:1});
  if(existingContact){
    // Never overwrite suppression, status, company, or confirmed contact version. Keep latest canonical lead-derived contact data.
    const prior=Object.fromEntries(DR_HEADERS.Contacts.map((k,i)=>[k,existingContact[i]===undefined?'':existingContact[i]]));
    const newer=Number.isFinite(Date.parse(prior.updated_at_utc))&&Date.parse(prior.updated_at_utc)>Date.parse(p.createdAt);
    if(!newer){prior.name=d.name;if(d.phone!==undefined)prior.phone=d.phone;prior.marketing_opt_in=d.marketingConsent;prior.updated_at_utc=p.createdAt;}
    rows.Contacts=drRow(DR_HEADERS.Contacts,prior);
  }else{
    rows.Contacts=drRow(DR_HEADERS.Contacts,{contact_id:p.contactId,normalized_email:d.email,name:d.name,phone:d.phone,
      created_at_utc:p.createdAt,marketing_opt_in:d.marketingConsent,updated_at_utc:p.createdAt});
  }
  if(d.planId!==undefined)rows.Packages=drRow(DR_HEADERS.Packages,{interest_id:p.reference,lead_id:p.reference,plan_id:d.planId,tenure_months:d.tenure,submitted_at_utc:p.createdAt,version:1});
  if(d.serviceIds&&d.serviceIds.length)rows.Carts=drRow(DR_HEADERS.Carts,{cart_id:p.reference,lead_id:p.reference,item_ids:JSON.stringify(d.serviceIds),submitted_at_utc:p.createdAt,version:1});
  rows['Automation Logs']=drRow(DR_HEADERS['Automation Logs'],{event_id:p.jobId,entity_id:p.reference,entity_version:1,destination:'sheets',status:'projected',last_outcome_code:'ROW_UPSERT',completed_at_utc:nowIso});
  return rows;
}
function drValueRanges(api, id, ranges) {
  const r=api.Spreadsheets.Values.batchGet(id,{ranges,majorDimension:'ROWS',valueRenderOption:'UNFORMATTED_VALUE'});
  if(!r||!Array.isArray(r.valueRanges)||r.valueRanges.length!==ranges.length)drError('PROJECTION_READ_FAILED');
  return r.valueRanges.map(x=>x.values||[]);
}
/* Production integration requires authorized Workbook ID and HMAC secret held only in Script Properties.
 * This projection is an export, not a transactional or payment authority. */
function drProject(api,id,p,nowIso) {
  const wanted=['Leads','Contacts',...(p.data.planId!==undefined?['Packages']:[]),...(p.data.serviceIds&&p.data.serviceIds.length?['Carts']:[]),'Automation Logs'];
  const meta=api.Spreadsheets.get(id,{fields:'sheets(properties(title,gridProperties(rowCount,columnCount)))'});
  const sizes={};
  for(const s of meta.sheets||[]){if(wanted.includes(s.properties.title))sizes[s.properties.title]=s.properties.gridProperties;}
  for(const n of wanted){const g=sizes[n];if(!g||g.rowCount<2||g.rowCount>DR_MAX_ROWS||g.columnCount<DR_HEADERS[n].length)drError('PROJECTION_CAPACITY_REVIEW');}
  const ranges=[];
  for(const n of wanted){ranges.push(drRange(n,'A1',drColumn(DR_HEADERS[n].length)+'1'));ranges.push(drRange(n,'A2',drColumn(DR_HEADERS[n].length)+sizes[n].rowCount));}
  const result=drValueRanges(api,id,ranges), slots={}, old={};
  for(let i=0;i<wanted.length;i++){
    const n=wanted[i],key=n==='Contacts'?p.contactId:n==='Automation Logs'?p.jobId:p.reference;
    if(!drHeaderOK(result[i*2][0],DR_HEADERS[n]))drError('PROJECTION_SCHEMA_MISMATCH');
    slots[n]=drSlot(result[i*2+1],key,sizes[n].rowCount);
  }
  wanted.forEach((n,i)=>{if(slots[n].existing)old[n]=result[i*2+1][slots[n].row-2]||[];});
  const existingEmailRows=result[wanted.indexOf('Contacts')*2+1];
  if(existingEmailRows.some(row=>row&&row[1]===p.data.email&&row[0]!==p.contactId))drError('CONTACT_KEY_CONFLICT');
  // Exact job replay: acknowledge only when corresponding projection rows still exist.
  if(slots['Automation Logs'].existing){
    const l=old['Automation Logs'];
    if(l[0]!==p.jobId||l[1]!==p.reference||Number(l[2])!==1||l[3]!=='sheets'||l[4]!=='projected'||
       !slots.Leads.existing||!drSameLead(old.Leads,p)||!slots.Contacts.existing||!drExistingContact(old.Contacts,p)||
       wanted.some(n=>!slots[n].existing))drError('PROJECTION_RECONCILIATION_REQUIRED');
    return {ok:true,reference:p.reference,jobId:p.jobId};
  }
  if(slots.Leads.existing||wanted.some(n=>!['Leads','Contacts','Automation Logs'].includes(n)&&slots[n].existing))drError('PROJECTION_RECONCILIATION_REQUIRED');
  if(slots.Contacts.existing&&!drExistingContact(old.Contacts,p))drError('CONTACT_KEY_CONFLICT');
  const rows=drProjectionRows(p,old.Contacts,nowIso);
  const data=wanted.map(n=>({range:drRange(n,'A'+slots[n].row,drColumn(DR_HEADERS[n].length)+slots[n].row),majorDimension:'ROWS',values:[rows[n]]}));
  // Explicit RAW prevents Sheets formula interpretation of any submitted text.
  const receipt=api.Spreadsheets.Values.batchUpdate({valueInputOption:'RAW',includeValuesInResponse:false,data},id);
  if(!receipt||receipt.totalUpdatedRows!==wanted.length||!Array.isArray(receipt.responses)||receipt.responses.length!==wanted.length)drError('PROJECTION_ACK_UNCERTAIN');
  return {ok:true,reference:p.reference,jobId:p.jobId};
}
function drJson(body) { return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON); }
function drFailure(e) {
  const reason=e&&e.drCode||'PROJECTION_PROVIDER_FAILURE';
  if(['PROJECTION_BUSY','PROJECTION_ACK_UNCERTAIN','PROJECTION_READ_FAILED'].includes(reason))return {ok:false,error:'unavailable',reason};
  if(reason==='PROJECTION_PROVIDER_FAILURE'){
    // Do not return raw provider details or exception text.
    const message=String(e&&e.message||'');
    const isQuota=/quota|too many requests|rate limit|service invoked too many times/i.test(message);
    return {ok:false,error:isQuota?'quota':'unavailable',reason};
  }
  return {ok:false,error:reason};
}
function doPost(e) {
  let lock;
  try {
    const props=PropertiesService.getScriptProperties();
    const id=props.getProperty('DR_PROJECTION_WORKBOOK_ID'),secret=props.getProperty('DR_PROJECTION_SECRET');
    if(!id||props.getProperty('DR_PROJECTION_ENABLED')!=='true'||!e||!e.postData||
       !e.postData.type||!/^application\/json(?:;|$)/i.test(e.postData.type))drError('NOT_CONFIGURED_OR_INVALID');
    const now=Math.floor(Date.now()/1000),p=drValidateEnvelope(e.postData.contents,secret,now,Utilities);
    lock=LockService.getScriptLock();if(!lock.tryLock(5000))drError('PROJECTION_BUSY');
    return drJson(drProject(Sheets,id,p,new Date().toISOString()));
  }catch(e){return drJson(drFailure(e));}
  finally{if(lock&&lock.hasLock())lock.releaseLock();}
}
