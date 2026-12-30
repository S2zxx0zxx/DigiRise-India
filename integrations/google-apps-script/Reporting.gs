const DR_R_HEADERS={"Overview":["date_ist","visitors","sessions","accepted_leads","qualified_leads","hot_leads","confirmed_meetings","pending_quotes","paid_orders","refunded_orders","currency","gross_minor","refund_minor","fee_minor","fee_tax_minor","net_settlement_minor","failed_workflows","pending_followups","source_as_of_utc"],"Traffic":["aggregate_id","date_ist","source","medium","campaign","visitors","sessions","engaged_sessions","page_views","key_events","source_as_of_utc"],"Leads":["lead_id","contact_id","company_id","submitted_at_utc","inquiry_type","service_id","plan_id","budget_minor","currency","priority","score","status","source","medium","campaign","consent_version","marketing_opt_in","consent_at_utc","updated_at_utc","version"],"Meetings":["meeting_id","lead_id","provider_event_ref","provider_invitee_ref","start_utc","end_utc","timezone","status","updated_at_utc","version"],"Quotations":["quote_id","lead_id","catalog_version","service_or_plan_id","tenure_months","subtotal_minor","tax_minor","external_cost_minor","total_minor","currency","approval_ref","status","expiry_utc","updated_at_utc","version"],"Payments":["payment_record_id","order_id","quote_id","provider_order_ref","provider_payment_ref","currency","expected_minor","received_minor","refund_minor","fee_minor","fee_tax_minor","net_settlement_minor","status","settlement_status","updated_at_utc","version"],"Follow-ups":["followup_id","lead_id","contact_id","action_type","permitted","stop_reason","scheduled_at_utc","last_attempt_utc","status","version"],"Marketing":["aggregate_id","date_ist","platform","source","medium","campaign","impressions","reach","clicks","engagements","source_as_of_utc"],"Revenue":["reconciliation_id","date_ist","currency","gross_collected_minor","refund_minor","fee_minor","fee_tax_minor","net_settlement_minor","recognized_revenue_minor","expenses_minor","reconciliation_status","source_as_of_utc"],"Automation Logs":["event_id","entity_id","entity_version","destination","status","retry_count","next_retry_at_utc","last_outcome_code","redacted_error","completed_at_utc"]};
const DR_R_FIELDS={"Overview":["date_ist","visitors","sessions","accepted_leads","qualified_leads","hot_leads","confirmed_meetings","pending_quotes","paid_orders","refunded_orders","currency","gross_minor","refund_minor","fee_minor","fee_tax_minor","net_settlement_minor","failed_workflows","pending_followups","source_as_of_utc"],"Traffic":["aggregate_id","date_ist","source_as_of_utc"],"Leads":["lead_id","submitted_at_utc"],"Meetings":["meeting_id","provider_event_ref","provider_invitee_ref","start_utc","status"],"Quotations":["quote_id","status","expiry_utc"],"Payments":["payment_record_id","provider_order_ref","provider_payment_ref","currency","expected_minor","received_minor","refund_minor","fee_minor","fee_tax_minor","net_settlement_minor","status","settlement_status"],"Follow-ups":["followup_id","permitted","stop_reason","scheduled_at_utc","status"],"Marketing":["aggregate_id","date_ist","source_as_of_utc"],"Revenue":["reconciliation_id","date_ist","currency","gross_collected_minor","refund_minor","fee_minor","fee_tax_minor","net_settlement_minor","recognized_revenue_minor","expenses_minor","reconciliation_status","source_as_of_utc"],"Automation Logs":["event_id","destination","status","retry_count","next_retry_at_utc","completed_at_utc"]};

const DR_R_MAX_ROWS=10000;
const DR_R_MAX_CURRENCIES=12;
const DR_R_TZ_OFFSET=330*60000;
const DR_R_DAY_MS=86400000;
const DR_R_COUNTS=['visitors','sessions','accepted_leads','qualified_leads','hot_leads','confirmed_meetings','pending_quotes','paid_orders','refunded_orders','failed_workflows','pending_followups'];
const DR_R_MONEY=['gross_collected_minor','refund_minor','fee_minor','fee_tax_minor','net_settlement_minor','recognized_revenue_minor','expenses_minor'];
const DR_R_COMPARE={gross_collected_minor:'gross_minor',refund_minor:'refund_minor',fee_minor:'fee_minor',fee_tax_minor:'fee_tax_minor',net_settlement_minor:'net_settlement_minor'};
const DR_R_QUEUE=['pending','queued','retry','retrying','pending_retry','processing'];
const DR_R_FAILURE=['failed','dead','dead_letter','blocked','manual_review'];
const DR_R_FOLLOWUP=['pending','queued','scheduled','retry'];
function drRError(code){const e=new Error(code);e.drReportCode=code;throw e;}
function drRBlank(x){return x===undefined||x===null||x==='';}
function drRInteger(x){return typeof x==='number'&&Number.isSafeInteger(x)&&x>=0;}
function drRMoneyInteger(x,k){return typeof x==='number'&&Number.isSafeInteger(x)&&(x>=0||k==='net_settlement_minor'||k==='recognized_revenue_minor');}
function drRStatus(v){return typeof v==='string'?v.trim().toLowerCase():'';}
function drRCurrency(v){return typeof v==='string'&&/^[A-Z]{3}$/.test(v);}
function drRTime(v){
  if(typeof v!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(v))return null;
  const t=Date.parse(v);if(!Number.isFinite(t))return null;
  const normalized=v.length===20?v.slice(0,-1)+'.000Z':v;
  return new Date(t).toISOString()===normalized?t:null;
}
function drRDay(ms){return new Date(ms+DR_R_TZ_OFFSET).toISOString().slice(0,10);}
function drRDayMs(d){
  if(typeof d!=='string'||!/^\d{4}-\d\d-\d\d$/.test(d))drRError('INVALID_REPORT_DAY');
  const t=Date.parse(d+'T00:00:00.000Z');
  if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==d)drRError('INVALID_REPORT_DAY');
  return t-DR_R_TZ_OFFSET;
}
function drRPreviousDay(now){return drRDay(now-DR_R_DAY_MS);}
function drRMetric(status,value,reason){
  const r={status,value:value===undefined?null:value};
  if(reason)r.reason=reason;
  return r;
}
function drRFresh(row,dayEnd,now,freshMs){
  const mark=drRTime(row.source_as_of_utc);
  if(drRBlank(row.source_as_of_utc))return {status:'MISSING',reason:'SOURCE_WATERMARK_ABSENT'};
  if(mark===null||mark>now+300000)return {status:'INVALID',reason:'SOURCE_WATERMARK_INVALID'};
  if(mark<dayEnd)return {status:'STALE',reason:'SOURCE_WATERMARK_PRECEDES_DAY_CLOSE',source_as_of_utc:row.source_as_of_utc};
  if(now-mark>freshMs)return {status:'STALE',reason:'SOURCE_WATERMARK_OLDER_THAN_LIMIT',source_as_of_utc:row.source_as_of_utc};
  return {status:'OBSERVED_PROJECTION',source_as_of_utc:row.source_as_of_utc};
}
function drRRowsByDay(rows,day){
  const out=[],invalid=rows.filter(r=>{
    try{drRDayMs(r.date_ist);return false;}catch(_){return true;}
  }).length;
  for(const r of rows)if(r.date_ist===day)out.push(r);
  return {rows:out,invalid};
}
function drRUnknownOverview(status,reason){
  return Object.fromEntries(DR_R_COUNTS.map(k=>[k,drRMetric(status,null,reason)]));
}
function drROverview(rows,day,dayEnd,now,freshMs){
  const picked=drRRowsByDay(rows,day);
  if(picked.invalid)return {status:'INVALID',metrics:drRUnknownOverview('INVALID','OVERVIEW_DATE_INVALID'),rows:[],invalidDateRows:picked.invalid};
  if(!picked.rows.length)return {status:'MISSING',metrics:drRUnknownOverview('MISSING','NO_DAILY_OVERVIEW_PROJECTION'),rows:[]};
  const seen=new Set();
  for(const row of picked.rows){
    const currency=drRBlank(row.currency)?'':row.currency;
    if((currency&&!drRCurrency(currency))||seen.has(currency)){
      return {status:'INVALID',metrics:drRUnknownOverview('INVALID','AMBIGUOUS_DAILY_OVERVIEW_ROWS'),rows:[]};
    }
    seen.add(currency);
  }
  const annotated=picked.rows.map(row=>({row,fresh:drRFresh(row,dayEnd,now,freshMs)}));
  const metrics={};
  for(const key of DR_R_COUNTS){
    const entries=annotated.map(x=>x.row[key]);
    if(entries.some(v=>!drRBlank(v)&&!drRInteger(v))){
      metrics[key]=drRMetric('INVALID',null,'NON_INTEGER_OR_NEGATIVE_COUNT');continue;
    }
    if(entries.some(drRBlank)){
      metrics[key]=drRMetric('MISSING',null,'DAILY_METRIC_NOT_POPULATED');continue;
    }
    if(new Set(entries).size!==1){
      metrics[key]=drRMetric('INVALID',null,'CONFLICTING_COUNTS_ACROSS_CURRENCIES');continue;
    }
    const unavailable=annotated.map(x=>x.fresh).find(f=>f.status!=='OBSERVED_PROJECTION');
    if(unavailable){
      metrics[key]=drRMetric(unavailable.status,null,unavailable.reason);
      // Prior observed data is deliberately not represented as the current value.
      if(unavailable.status==='STALE')metrics[key].lastObserved=entries[0];
      continue;
    }
    metrics[key]=drRMetric('OBSERVED_PROJECTION',entries[0]);
  }
  // Currency-specific rows share counts; repeated identical counts are never summed.
  return {status:Object.values(metrics).every(x=>x.status==='OBSERVED_PROJECTION')?'OBSERVED_PROJECTION':'PARTIAL',metrics,rows:annotated,
    sourceAsOfUtc:annotated.map(x=>x.fresh.source_as_of_utc||null)};
}
function drRRevenue(rows,day,dayEnd,now,freshMs,overviewRows){
  const picked=drRRowsByDay(rows,day), byCurrency=new Map(), invalidCurrencyRows=picked.rows.filter(r=>!drRCurrency(r.currency)).length;
  for(const row of picked.rows){
    if(drRCurrency(row.currency)){
      const group=byCurrency.get(row.currency)||[];group.push(row);byCurrency.set(row.currency,group);
    }
  }
  if(byCurrency.size>DR_R_MAX_CURRENCIES)drRError('REPORT_CURRENCY_CAPACITY_REVIEW');
  const groups=[];
  const seenReconciliationIds=new Set(),duplicateReconciliationIds=new Set();
  for(const row of rows){
    const key=row.reconciliation_id;
    if(typeof key==='string'&&key){if(seenReconciliationIds.has(key))duplicateReconciliationIds.add(key);seenReconciliationIds.add(key);}
  }
  for(const [currency,group] of Array.from(byCurrency.entries()).sort()){
    let groupStatus,reason,mark=null,row=group[0];
    if(picked.invalid||invalidCurrencyRows){groupStatus='INVALID';reason='REVENUE_DATE_OR_CURRENCY_INVALID';}
    else if(group.length!==1){groupStatus='INVALID';reason='DAILY_CURRENCY_SCOPE_AMBIGUOUS';}
    else if(typeof row.reconciliation_id!=='string'||!row.reconciliation_id||duplicateReconciliationIds.has(row.reconciliation_id)){groupStatus='INVALID';reason='RECONCILIATION_ID_INVALID_OR_DUPLICATE';}
    else if(drRStatus(row.reconciliation_status)!=='reconciled'){groupStatus='UNRECONCILED';reason='RECONCILIATION_NOT_CONFIRMED';}
    else {const f=drRFresh(row,dayEnd,now,freshMs);groupStatus=f.status;reason=f.reason;mark=f.source_as_of_utc||null;}
    const money={};
    for(const k of DR_R_MONEY){
      const v=row[k];
      if(groupStatus!=='OBSERVED_PROJECTION'){
        money[k]=drRMetric(groupStatus,null,reason);
        if(groupStatus==='STALE'&&drRMoneyInteger(v,k))money[k].lastObserved=v;
      }else if(drRBlank(v)){money[k]=drRMetric('MISSING',null,'AMOUNT_NOT_POPULATED');}
      else if(!drRMoneyInteger(v,k)){money[k]=drRMetric('INVALID',null,'AMOUNT_NOT_SAFE_INTEGER_MINOR_UNITS');}
      else money[k]=drRMetric('OBSERVED_PROJECTION',v);
    }
    const ov=overviewRows.find(x=>x.row.currency===currency), comparisons={};
    for(const [k,ok] of Object.entries(DR_R_COMPARE)){
      if(!ov||ov.fresh.status!=='OBSERVED_PROJECTION'||money[k].status!=='OBSERVED_PROJECTION'||!drRMoneyInteger(ov.row[ok],k)){
        comparisons[k]='NOT_COMPARABLE';
      }else comparisons[k]=money[k].value===ov.row[ok]?'MATCHED_PROJECTIONS':'MISMATCH';
    }
    const states=Object.values(comparisons);
    groups.push({currency,status:groupStatus==='OBSERVED_PROJECTION'&&Object.values(money).some(x=>x.status!=='OBSERVED_PROJECTION')?'PARTIAL':groupStatus,
      sourceAsOfUtc:mark,minorUnits:money,overviewReconciliation:states.includes('MISMATCH')?'MISMATCH':states.every(x=>x==='MATCHED_PROJECTIONS')?'MATCHED_PROJECTIONS':'NOT_COMPARABLE',
      fieldComparisons:comparisons});
  }
  const overviewOnlyCurrencies=overviewRows.filter(x=>drRCurrency(x.row.currency)&&!byCurrency.has(x.row.currency)).map(x=>x.row.currency);
  return {status:picked.invalid||invalidCurrencyRows?'INVALID':!groups.length?'MISSING':groups.every(g=>g.status==='OBSERVED_PROJECTION'&&g.overviewReconciliation==='MATCHED_PROJECTIONS')&&!overviewOnlyCurrencies.length?'OBSERVED_PROJECTION':'PARTIAL',
    // No global total, no FX conversion, no provider settlement assurance.
    groups,overviewOnlyCurrencies,invalidDateRows:picked.invalid,invalidCurrencyRows};
}
function drRKeyQuality(rows,key){
  let invalid=0,duplicates=0;const seen=new Set();
  for(const row of rows){
    const v=row[key];
    if(typeof v!=='string'||!v.trim()||v.trim()!==v){invalid++;continue;}
    if(seen.has(v))duplicates++;seen.add(v);
  }
  return {invalidKeys:invalid,duplicateKeys:duplicates};
}
function drROutputQuality(rows,key,measure){
  const q=drRKeyQuality(rows,key);
  if(q.invalidKeys||q.duplicateKeys)return {status:'INVALID_PROJECTION',observed:null,...q};
  if(!rows.length)return {status:'NO_PROJECTED_ROWS',observed:null,...q};
  const m=measure(rows);
  return {...m,...q,status:m.invalidRecords?'INVALID_PROJECTION':'PARTIAL_PROJECTION'};
}
function drRLeads(rows,day,accepted){
  const report=drROutputQuality(rows,'lead_id',records=>{
    const bad=records.filter(r=>drRTime(r.submitted_at_utc)===null).length;
    return {invalidRecords:bad,observed:bad?null:records.filter(r=>drRDay(drRTime(r.submitted_at_utc))===day).length};
  });
  report.comparison=accepted.status!=='OBSERVED_PROJECTION'?'NOT_COMPARABLE':
    report.observed===null?(accepted.value>0&&report.status==='NO_PROJECTED_ROWS'?'MISSING_LEAD_PROJECTION':'NOT_COMPARABLE'):
    report.observed===accepted.value?'COUNTS_AGREE_IN_PROJECTION':'COUNT_MISMATCH';
  report.scope='Accepted lead records projected with original submitted timestamp. Coverage is not verified.';
  return report;
}
function drRDailySourceRows(rows,day,dayEnd,now,freshMs){
  const quality=drRKeyQuality(rows,'aggregate_id'),picked=drRRowsByDay(rows,day);
  if(quality.invalidKeys||quality.duplicateKeys||picked.invalid)return {status:'INVALID',observedRows:null,...quality,invalidDateRows:picked.invalid};
  if(!picked.rows.length)return {status:'MISSING',observedRows:null};
  const watermarks=picked.rows.map(r=>drRFresh(r,dayEnd,now,freshMs));
  const bad=watermarks.find(f=>f.status!=='OBSERVED_PROJECTION');
  return {status:bad?bad.status:'OBSERVED_PROJECTION',observedRows:picked.rows.length,
    reason:bad?bad.reason:undefined,scope:'Channel aggregate rows only. Unique visitors are not summed across segments.'};
}
function drRMeetings(rows,day){
  return drROutputQuality(rows,'meeting_id',records=>{
    let invalidRecords=0,confirmedScheduledOnDay=0;
    for(const r of records){
      const t=drRTime(r.start_utc),state=drRStatus(r.status);
      if(t===null||!state){invalidRecords++;continue;}
      if(['confirmed','scheduled','rescheduled'].includes(state)){
        if(typeof r.provider_event_ref!=='string'||!r.provider_event_ref||typeof r.provider_invitee_ref!=='string'||!r.provider_invitee_ref){invalidRecords++;continue;}
        if(drRDay(t)===day)confirmedScheduledOnDay++;
      }
    }
    return {observed:invalidRecords?null:confirmedScheduledOnDay,invalidRecords,scope:'Provider-referenced scheduled meeting starts on day, not booking creation count.'};
  });
}
function drRQuoteQueue(rows,now){
  return drROutputQuality(rows,'quote_id',records=>{
    let pending=0,expired=0,invalidRecords=0;
    for(const row of records){
      const state=drRStatus(row.status);
      if(!state){invalidRecords++;continue;}
      if(['pending','sent','awaiting_acceptance','payment_pending'].includes(state)){
        const expiry=drRTime(row.expiry_utc);
        if(expiry===null){invalidRecords++;continue;}
        if(expiry<=now)expired++;else pending++;
      }
    }
    return {observed:invalidRecords?null:pending,expiredCandidates:expired,invalidRecords,scope:'Current projected queue candidates, not a historical day-end total.'};
  });
}
function drRPaymentIntegrity(rows){
  return drROutputQuality(rows,'payment_record_id',records=>{
    let malformed=0,paidAmountDiscrepancies=0,refundDiscrepancies=0,missingProviderRefs=0,invalidFeeOrNetAmounts=0;
    for(const row of records){
      const state=drRStatus(row.status);
      if(!state||!drRCurrency(row.currency)||!drRInteger(row.expected_minor)){malformed++;continue;}
      // This checks projected row structure, not provider payment or settlement truth
      if(['captured','paid','partially_refunded','refunded','disputed'].includes(state)){
        if(typeof row.provider_order_ref!=='string'||!row.provider_order_ref||typeof row.provider_payment_ref!=='string'||!row.provider_payment_ref)missingProviderRefs++;
        if(!drRInteger(row.received_minor)||row.received_minor!==row.expected_minor)paidAmountDiscrepancies++;
        if(!drRBlank(row.refund_minor)&&(!drRInteger(row.refund_minor)||!drRInteger(row.received_minor)||row.refund_minor>row.received_minor))refundDiscrepancies++;
        for(const k of ['fee_minor','fee_tax_minor','net_settlement_minor'])if(!drRBlank(row[k])&&!drRMoneyInteger(row[k],k))invalidFeeOrNetAmounts++;
      }
    }
    return {observed:records.length,invalidRecords:malformed,paidAmountDiscrepancies,refundDiscrepancies,missingProviderRefs,invalidFeeOrNetAmounts,
      scope:'Current projected record structure only. No daily money totals or verified provider outcome inferred from these rows.'};
  });
}
function drRFollowupQueue(rows,now){
  return drROutputQuality(rows,'followup_id',records=>{
    let due=0,stoppedDue=0,invalidRecords=0;
    for(const row of records){
      const state=drRStatus(row.status);
      if(!state){invalidRecords++;continue;}
      if(DR_R_FOLLOWUP.includes(state)){
        const t=drRTime(row.scheduled_at_utc);
        if(t===null||typeof row.permitted!=='boolean'){invalidRecords++;continue;}
        if(t<=now){
          if(row.permitted!==true||!drRBlank(row.stop_reason))stoppedDue++;
          else due++;
        }
      }
    }
    return {observed:invalidRecords?null:due,stoppedDue,invalidRecords,
      scope:'Current due permitted projected follow-up candidates. This report does not send or schedule messages.'};
  });
}
function drRAutomationQueue(rows,now){
  return drROutputQuality(rows,'event_id',records=>{
    let failure=0,queued=0,dueRetry=0,unknownState=0,invalidRecords=0;
    for(const row of records){
      const state=drRStatus(row.status);
      if(DR_R_FAILURE.includes(state))failure++;
      else if(DR_R_QUEUE.includes(state)){
        queued++;const t=drRBlank(row.next_retry_at_utc)?null:drRTime(row.next_retry_at_utc);
        if(!drRBlank(row.next_retry_at_utc)&&t===null)invalidRecords++;
        else if(t!==null&&t<=now)dueRetry++;
      }else if(!['projected','completed','synced','delivered','succeeded'].includes(state))unknownState++;
      if(!drRBlank(row.retry_count)&&!drRInteger(row.retry_count))invalidRecords++;
    }
    return {observed:invalidRecords?null:failure,queued,dueRetry,unknownState,invalidRecords,
      scope:'Current projected workflow failure/retry rows, not day-specific failure total. No replay occurs here.'};
  });
}
function drRBuildDailySummary(input,day,now,opts){
  if(!Number.isFinite(now))drRError('INVALID_REPORT_CLOCK');
  const start=drRDayMs(day),end=start+DR_R_DAY_MS;
  if(end>now)drRError('REPORT_DAY_NOT_CLOSED');
  const maxAgeHours=opts&&opts.maxAgeHours!==undefined?opts.maxAgeHours:36;
  if(!Number.isSafeInteger(maxAgeHours)||maxAgeHours<1||maxAgeHours>168)drRError('INVALID_FRESHNESS_LIMIT');
  for(const key of Object.keys(DR_R_HEADERS))if(!Array.isArray(input[key]))drRError('REPORT_PROJECTION_SCHEMA_MISSING');
  const freshMs=maxAgeHours*3600000,ov=drROverview(input.Overview,day,end,now,freshMs);
  const revenue=drRRevenue(input.Revenue,day,end,now,freshMs,ov.rows);
  const observed={
    leads:drRLeads(input.Leads,day,ov.metrics.accepted_leads),
    meetings:drRMeetings(input.Meetings,day),
    quoteQueue:drRQuoteQueue(input.Quotations,now),
    paymentIntegrity:drRPaymentIntegrity(input.Payments),
    followupQueue:drRFollowupQueue(input['Follow-ups'],now),
    automationQueue:drRAutomationQueue(input['Automation Logs'],now),
    traffic:drRDailySourceRows(input.Traffic,day,end,now,freshMs),
    marketing:drRDailySourceRows(input.Marketing,day,end,now,freshMs)
  };
  const missingPaidProjection=observed.paymentIntegrity.status==='NO_PROJECTED_ROWS'&&
    ((ov.metrics.paid_orders.status==='OBSERVED_PROJECTION'&&ov.metrics.paid_orders.value>0)||
      (ov.metrics.refunded_orders.status==='OBSERVED_PROJECTION'&&ov.metrics.refunded_orders.value>0)||
      revenue.groups.some(g=>['gross_collected_minor','refund_minor','net_settlement_minor'].some(k=>g.minorUnits[k].status==='OBSERVED_PROJECTION'&&g.minorUnits[k].value!==0)));
  observed.paymentIntegrity.crossSourcePresence=missingPaidProjection?'MISSING_PAYMENT_PROJECTION':'NOT_DAILY_COMPARABLE';
  const structuralWarnings=Object.values(observed).filter(x=>x.status==='INVALID_PROJECTION'||x.status==='INVALID').length+
    (['COUNT_MISMATCH','MISSING_LEAD_PROJECTION'].includes(observed.leads.comparison)?1:0)+(missingPaidProjection?1:0)+
    (observed.paymentIntegrity.paidAmountDiscrepancies||0)+(observed.paymentIntegrity.refundDiscrepancies||0)+(observed.paymentIntegrity.missingProviderRefs||0)+(observed.paymentIntegrity.invalidFeeOrNetAmounts||0)+(observed.automationQueue.unknownState||0);
  const missingSource=ov.status!=='OBSERVED_PROJECTION'||revenue.status!=='OBSERVED_PROJECTION'||observed.traffic.status!=='OBSERVED_PROJECTION'||observed.marketing.status!=='OBSERVED_PROJECTION';
  return {version:1,reportDateIst:day,generatedAtUtc:new Date(now).toISOString(),timeZone:'Asia/Kolkata',freshnessLimitHours:maxAgeHours,
    status:missingSource||structuralWarnings?'PARTIAL_OR_REVIEW':'OBSERVED_PROJECTION',
    providerAcceptanceVerified:false,
    statusMeaning:'Private projection report only. Missing, stale or unreconciled data is not zero. Provider acceptance requires separate evidence.',
    activity:ov.metrics,overviewSourceAsOfUtc:ov.sourceAsOfUtc||[],
    revenue,observed,structuralWarnings};
}
/* Read only selected columns. No Contacts, names/emails, raw prompt messages, private links or customer documents. */
function drRColumn(i){let a='';while(i>0){i--;a=String.fromCharCode(65+i%26)+a;i=Math.floor(i/26);}return a;}
function drRRange(n,a,b){return "'"+n+"'!"+a+':'+b;}
function drRReadProjection(api,id){
  const meta=api.Spreadsheets.get(id,{fields:'sheets(properties(title,gridProperties(rowCount,columnCount)))'});
  const sizes={};for(const s of meta.sheets||[]){if(Object.prototype.hasOwnProperty.call(DR_R_HEADERS,s.properties.title))sizes[s.properties.title]=s.properties.gridProperties;}
  const ranges=[],specs=[],out={};
  for(const n of Object.keys(DR_R_HEADERS)){
    const headers=DR_R_HEADERS[n],g=sizes[n];
    if(!g||g.rowCount<2||g.rowCount>DR_R_MAX_ROWS||g.columnCount<headers.length)drRError('REPORT_PROJECTION_CAPACITY_OR_SCHEMA');
    ranges.push(drRRange(n,'A1',drRColumn(headers.length)+'1'));specs.push({sheet:n,type:'header'});
    for(const f of DR_R_FIELDS[n]){
      const col=drRColumn(headers.indexOf(f)+1);
      ranges.push(drRRange(n,col+'2',col+g.rowCount));specs.push({sheet:n,type:'field',field:f});
    }
    out[n]={};
  }
  // Keep provider requests bounded and avoid URL length and per-request limits.
  for(let i=0;i<ranges.length;i+=35){
    const wanted=ranges.slice(i,i+35),r=api.Spreadsheets.Values.batchGet(id,{ranges:wanted,majorDimension:'ROWS',valueRenderOption:'UNFORMATTED_VALUE'});
    if(!r||!Array.isArray(r.valueRanges)||r.valueRanges.length!==wanted.length)drRError('REPORT_PROJECTION_READ_FAILED');
    for(let j=0;j<wanted.length;j++){
      const s=specs[i+j],v=r.valueRanges[j].values||[];
      if(s.type==='header'){
        const expect=DR_R_HEADERS[s.sheet],got=v[0]||[];
        if(got.length!==expect.length||!expect.every((x,k)=>got[k]===x))drRError('REPORT_PROJECTION_SCHEMA_MISMATCH');
      }else{out[s.sheet][s.field]=v;}
    }
  }
  const records={};
  for(const [n,fields] of Object.entries(out)){
    const len=Math.max(0,...Object.values(fields).map(v=>v.length));
    records[n]=[];
    for(let i=0;i<len;i++){
      const row={};for(const [field,values] of Object.entries(fields)){row[field]=values[i]&&values[i][0]!==undefined?values[i][0]:'';}
      if(Object.values(row).some(v=>!drRBlank(v)))records[n].push(row);
    }
  }
  return records;
}
/* Trigger entry point; reads projection and saves only redacted summary to owner-only Script Properties.
 * No email, no notifications, no third-party writes, no workbook mutation. */
function drDailyReport(){
  const props=PropertiesService.getScriptProperties(),now=Date.now(),day=drRPreviousDay(now);
  const configured=props.getProperty('DR_REPORT_ENABLED')==='true'&&!!props.getProperty('DR_PROJECTION_WORKBOOK_ID');
  if(!configured)return {status:'NOT_CONFIGURED',reportDateIst:day,providerAcceptanceVerified:false};
  let lock;
  try{
    lock=LockService.getScriptLock();if(!lock.tryLock(5000))drRError('REPORT_BUSY');
    const rows=drRReadProjection(Sheets,props.getProperty('DR_PROJECTION_WORKBOOK_ID'));
    const max=props.getProperty('DR_REPORT_MAX_AGE_HOURS'),result=drRBuildDailySummary(rows,day,now,{maxAgeHours:max?Number(max):36});
    const json=JSON.stringify(result);
    // Apps Script per-value storage is limited; a too-large report must not silently truncate or overwrite.
    if(json.length>8000)drRError('REPORT_STATE_TOO_LARGE');
    props.setProperties({DR_REPORT_LAST_SUMMARY:json,DR_REPORT_LAST_ATTEMPT:JSON.stringify({status:result.status,reportDateIst:day,attemptedAtUtc:new Date(now).toISOString()})},false);
    return result;
  }catch(e){
    const failure={status:'BLOCKED',reportDateIst:day,attemptedAtUtc:new Date(now).toISOString(),reason:e&&e.drReportCode||'REPORT_PROVIDER_FAILURE',providerAcceptanceVerified:false};
    // Preserve prior summary but mark the latest attempt as blocked; never expose provider error text.
    props.setProperty('DR_REPORT_LAST_ATTEMPT',JSON.stringify(failure));
    return failure;
  }finally{if(lock&&lock.hasLock())lock.releaseLock();}
}
/* Owner manual read. Distinguish latest failed attempt from older available summary. */
function drReadLatestDailyReport(){
  const props=PropertiesService.getScriptProperties(),now=Date.now(),expected=drRPreviousDay(now);
  if(props.getProperty('DR_REPORT_ENABLED')!=='true')return {status:'NOT_CONFIGURED',expectedReportDateIst:expected};
  let summary,attempt;
  try{summary=JSON.parse(props.getProperty('DR_REPORT_LAST_SUMMARY')||'null');attempt=JSON.parse(props.getProperty('DR_REPORT_LAST_ATTEMPT')||'null');}
  catch(_){return {status:'INVALID_SAVED_STATE',expectedReportDateIst:expected};}
  if(!summary)return {status:attempt&&attempt.status==='BLOCKED'?'BLOCKED':'MISSING',expectedReportDateIst:expected,latestAttempt:attempt};
  return {status:attempt&&attempt.reportDateIst===expected&&attempt.status==='BLOCKED'?'BLOCKED':summary.reportDateIst===expected?summary.status:'STALE',
    expectedReportDateIst:expected,latestAttempt:attempt,summary};
}
/* Explicit owner-only setup; DO NOT call automatically or in this candidate task.
 * Requires an approved isolated account/runtime and additional script.scriptapp scope. */
function drInstallDailyReportTrigger(){
  const props=PropertiesService.getScriptProperties();
  if(props.getProperty('DR_REPORT_ENABLED')!=='true'||props.getProperty('DR_REPORT_TRIGGER_ALLOWED')!=='true')return {status:'NOT_CONFIGURED'};
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(5000))return {status:'BLOCKED',reason:'REPORT_BUSY'};
  try{
    const existing=ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='drDailyReport');
    if(existing.length>1)return {status:'BLOCKED',reason:'DUPLICATE_TRIGGER_REVIEW'};
    if(existing.length===1)return {status:'EXISTS_UNVERIFIED_SCHEDULE',reason:'OWNER_MUST_CHECK_ACTUAL_TRIGGER_CADENCE'};
    ScriptApp.newTrigger('drDailyReport').timeBased().everyDays(1).atHour(9).inTimezone('Asia/Kolkata').create();
    return {status:'CREATED',scheduledHourIst:9,precision:'Hourly scheduling window'};
  }finally{lock.releaseLock();}
}
