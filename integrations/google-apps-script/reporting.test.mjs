
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const utc='2026-12-31T03:30:00.000Z',now=Date.parse(utc),day='2026-12-30',fresh='2026-12-31T02:30:00.000Z';
class FixedDate extends Date {static now(){return now;}}
const ctx=vm.createContext({Date:FixedDate,console});
vm.runInContext(fs.readFileSync(new URL('./Reporting.gs',import.meta.url),'utf8')+'\nthis.DR_R_HEADERS=DR_R_HEADERS;this.DR_R_FIELDS=DR_R_FIELDS;this.DR_R_COUNTS=DR_R_COUNTS;this.DR_R_MONEY=DR_R_MONEY;',ctx);
const headers=ctx.DR_R_HEADERS,fields=ctx.DR_R_FIELDS,countKeys=ctx.DR_R_COUNTS,moneyKeys=ctx.DR_R_MONEY;
const empty=()=>Object.fromEntries(Object.keys(headers).map(n=>[n,[]]));
const report=(rows,opts)=>ctx.drRBuildDailySummary(rows,day,now,opts);
const ov=(currency='INR',counts={},money={},mark=fresh)=>({date_ist:day,currency,source_as_of_utc:mark,...Object.fromEntries(countKeys.map(k=>[k,0])),gross_minor:0,refund_minor:0,fee_minor:0,fee_tax_minor:0,net_settlement_minor:0,...counts,...money});
const revenue=(currency='INR',amounts={},mark=fresh)=>({date_ist:day,currency,reconciliation_id:'rev-'+currency,reconciliation_status:'reconciled',source_as_of_utc:mark,...Object.fromEntries(moneyKeys.map(k=>[k,0])),...amounts});
const baseline=()=>{let r=empty();r.Overview.push(ov());r.Revenue.push(revenue());r.Traffic.push({aggregate_id:'t1',date_ist:day,source_as_of_utc:fresh});r.Marketing.push({aggregate_id:'m1',date_ist:day,source_as_of_utc:fresh});return r;}
function fakeProvider(tables,opts={}){
  const calls=[];
  function column(s){return s.split('').reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1;}
  const service={Spreadsheets:{get:(id,args)=>{calls.push({method:'get',fields:args.fields});return{sheets:Object.entries(headers).map(([title,h])=>({properties:{title,gridProperties:{rowCount:1000,columnCount:26}}}))}},Values:{
    batchGet:(id,args)=>{calls.push({method:'batchGet',ranges:args.ranges});if(opts.fail)throw Error('SECRET provider error');
      return{valueRanges:args.ranges.map(r=>{const m=r.match(/^'(.+)'!([A-Z]+)(\d+):([A-Z]+)(\d+)$/);assert.ok(m,r);
        const [,name,start,from,end,to]=m;const cols=headers[name],data=tables[name];assert.ok(cols&&data);
        const c1=column(start),c2=column(end),y1=Number(from),y2=Number(to);
        if(y1===1){const h=opts.badHeader===name?['bad',...cols.slice(1)]:cols;return{values:[Array.from(h).slice(c1,c2+1)]};}
        const values=data.slice(y1-2,y2-1).map(row=>Array.from(cols).slice(c1,c2+1).map(k=>row[k]===undefined?'':row[k]));return{values};})};
    }
  }}};
  return{service,calls};
}
function fakeRuntime(rows,propsData={},options={}){
  const provider=fakeProvider(rows,options);
  const state={...propsData};let writes=0,created=0;
  const props={getProperty:(k)=>state[k]||null,setProperty:(k,v)=>{writes++;state[k]=v},setProperties:(obj)=>{writes++;Object.assign(state,obj)}};
  const lock={tryLock:()=>!options.busy,hasLock:()=>!options.busy,releaseLock:()=>{}};
  let current=options.existingTriggers||0;
  const triggerApi={getProjectTriggers:()=>Array.from({length:current},()=>({getHandlerFunction:()=> 'drDailyReport'})),
    newTrigger:name=>{assert.equal(name,'drDailyReport');return{timeBased(){return this},everyDays(v){assert.equal(v,1);return this},atHour(v){assert.equal(v,9);return this},inTimezone(v){assert.equal(v,'Asia/Kolkata');return this},create(){created++;current++}}}};
  ctx.Sheets=provider.service;ctx.PropertiesService={getScriptProperties:()=>props};ctx.LockService={getScriptLock:()=>lock};ctx.ScriptApp=triggerApi;
  return{state,provider,get writes(){return writes},get created(){return created}};
}
test('IST date boundary, prior closed day and invalid date rejection',()=>{
  assert.equal(ctx.drRDay(Date.parse('2026-12-30T18:29:59Z')),day);
  assert.equal(ctx.drRDay(Date.parse('2026-12-30T18:30:00Z')),'2026-12-31');
  assert.equal(ctx.drRPreviousDay(now),day);
  assert.throws(()=>ctx.drRBuildDailySummary(empty(),'2026-12-31',now),/REPORT_DAY_NOT_CLOSED/);
  assert.throws(()=>ctx.drRBuildDailySummary(empty(),'2026-02-30',now),/INVALID_REPORT_DAY/);
});
test('empty Google workbook is missing, not zero traffic or paid revenue',()=>{
  const r=report(empty());assert.equal(r.status,'PARTIAL_OR_REVIEW');
  for(const k of countKeys){assert.equal(r.activity[k].status,'MISSING');assert.equal(r.activity[k].value,null);}
  assert.equal(r.revenue.status,'MISSING');assert.equal(r.revenue.groups.length,0);
  assert.equal(r.observed.leads.status,'NO_PROJECTED_ROWS');assert.equal(r.observed.paymentIntegrity.observed,null);
  assert.equal(r.providerAcceptanceVerified,false);
});
test('fresh explicitly observed zero is reported and never confused with missing',()=>{
  const r=report(baseline());assert.equal(r.status,'OBSERVED_PROJECTION');
  for(const k of countKeys){assert.equal(r.activity[k].status,'OBSERVED_PROJECTION');assert.equal(r.activity[k].value,0);}
  const g=r.revenue.groups[0];assert.equal(g.currency,'INR');assert.equal(g.minorUnits.net_settlement_minor.value,0);assert.equal(g.overviewReconciliation,'MATCHED_PROJECTIONS');
  assert.equal(r.providerAcceptanceVerified,false);
});
test('closed-day watermark stale/missing/future never treated as current zero',()=>{
  for(const mark of ['2026-12-30T18:29:00.000Z','','2027-01-01T00:00:00.000Z']){
    const x=baseline();x.Overview=[ov('INR',{}, {},mark)];x.Revenue=[revenue('INR',{},mark)];
    const r=report(x),status=mark===''?'MISSING':mark.startsWith('2027')?'INVALID':'STALE';
    assert.equal(r.activity.sessions.status,status);assert.equal(r.activity.sessions.value,null);assert.equal(r.revenue.groups[0].minorUnits.gross_collected_minor.value,null);
  }
  let x=baseline();x.Overview=[ov('INR',{}, {},'2026-12-30T19:00:00.000Z')];const r=report(x,{maxAgeHours:2});
  assert.equal(r.activity.sessions.status,'STALE');assert.equal(r.activity.sessions.lastObserved,0);
});
test('different currencies are not added; repeated daily counts counted once',()=>{
  const x=baseline();x.Overview=[ov('INR',{visitors:50},{gross_minor:10000}),ov('USD',{visitors:50},{gross_minor:2000})];
  x.Revenue=[revenue('INR',{gross_collected_minor:10000}),revenue('USD',{gross_collected_minor:2000})];
  const r=report(x);
  assert.equal(r.activity.visitors.value,50);assert.equal(r.revenue.groups.length,2);
  assert.equal(r.revenue.groups.find(g=>g.currency==='INR').minorUnits.gross_collected_minor.value,10000);
  assert.equal(r.revenue.groups.find(g=>g.currency==='USD').minorUnits.gross_collected_minor.value,2000);
  assert.equal(r.revenue.total,undefined);
  x.Overview[1].visitors=60;assert.equal(report(x).activity.visitors.status,'INVALID');
});
test('no financial output inferred from leads or paid/captured rows',()=>{
  const x=empty();
  x.Leads=[{lead_id:'lead-a',submitted_at_utc:'2026-12-30T01:00:00.000Z'}];
  x.Payments=[{payment_record_id:'p-a',provider_order_ref:'secret-order',provider_payment_ref:'secret-payment',currency:'INR',expected_minor:99900,received_minor:99900,status:'paid'}];
  const r=report(x);
  assert.equal(r.activity.paid_orders.value,null);assert.equal(r.revenue.status,'MISSING');
  assert.equal(r.observed.leads.observed,1);assert.equal(r.observed.leads.status,'PARTIAL_PROJECTION');
  assert.equal(r.observed.paymentIntegrity.observed,1);assert.ok(!JSON.stringify(r).includes('secret-payment'));
});
test('duplicate and unreconciled revenue fail closed; mismatch remains a gate',()=>{
  let x=baseline();x.Revenue[0].reconciliation_status='pending';let r=report(x);
  assert.equal(r.revenue.groups[0].status,'UNRECONCILED');assert.equal(r.revenue.groups[0].minorUnits.gross_collected_minor.value,null);
  x=baseline();x.Revenue.push({...revenue(),reconciliation_id:'another'});r=report(x);assert.equal(r.revenue.groups[0].status,'INVALID');
  x=baseline();x.Revenue[0].gross_collected_minor=12;r=report(x);assert.equal(r.revenue.groups[0].overviewReconciliation,'MISMATCH');assert.equal(r.status,'PARTIAL_OR_REVIEW');
  x=baseline();x.Revenue.push({...revenue(),currency:'USD',date_ist:'2026-12-29'});r=report(x);assert.equal(r.revenue.groups[0].status,'INVALID');
});
test('leading zeros, unsafe ints and negative counts are unavailable',()=>{
  const x=baseline();x.Overview[0].visitors='0';x.Overview[0].sessions=-1;x.Revenue[0].gross_collected_minor=Number.MAX_SAFE_INTEGER+1;const r=report(x);
  assert.equal(r.activity.visitors.status,'INVALID');assert.equal(r.activity.sessions.status,'INVALID');assert.equal(r.revenue.groups[0].minorUnits.gross_collected_minor.status,'INVALID');
});
test('lead duplicate/invalid timestamp, payment discrepancies and follow-up stop guard',()=>{
  let x=baseline();x.Leads=[{lead_id:'l1',submitted_at_utc:'2026-12-30T01:00:00.000Z'},{lead_id:'l1',submitted_at_utc:'2026-12-30T02:00:00.000Z'}];
  x.Payments=[{payment_record_id:'p1',currency:'INR',status:'captured',expected_minor:100,received_minor:99,refund_minor:101}];
  x['Follow-ups']=[{followup_id:'f1',permitted:true,scheduled_at_utc:'2026-12-31T02:00:00.000Z',status:'pending'},
    {followup_id:'f2',permitted:true,stop_reason:'customer_opt_out',scheduled_at_utc:'2026-12-31T02:00:00.000Z',status:'scheduled'},
    {followup_id:'f3',permitted:false,scheduled_at_utc:'2026-12-31T02:00:00.000Z',status:'pending'}];
  const r=report(x);assert.equal(r.observed.leads.status,'INVALID_PROJECTION');
  assert.equal(r.observed.paymentIntegrity.missingProviderRefs,1);assert.equal(r.observed.paymentIntegrity.paidAmountDiscrepancies,1);
  assert.equal(r.observed.paymentIntegrity.refundDiscrepancies,1);assert.equal(r.observed.followupQueue.observed,1);assert.equal(r.observed.followupQueue.stoppedDue,2);
  assert.equal(r.status,'PARTIAL_OR_REVIEW');
});
test('meeting and quote observations distinguish local scheduled day and current queue',()=>{
  const x=baseline();
  x.Meetings=[{meeting_id:'m1',provider_event_ref:'provider-e',provider_invitee_ref:'provider-i',start_utc:'2026-12-29T20:00:00.000Z',status:'confirmed'}];
  x.Quotations=[{quote_id:'q1',status:'sent',expiry_utc:'2027-01-01T00:00:00.000Z'},{quote_id:'q2',status:'sent',expiry_utc:'2026-12-30T00:00:00.000Z'}];
  const r=report(x);assert.equal(r.observed.meetings.observed,1);assert.equal(r.activity.confirmed_meetings.value,0); // separate measure, not invented booking
  assert.equal(r.observed.quoteQueue.observed,1);assert.equal(r.observed.quoteQueue.expiredCandidates,1);
});
test('provider reader validates exact header, uses selected narrow columns and never accesses contacts',()=>{
  const x=baseline();let f=fakeProvider(x);let records=ctx.drRReadProjection(f.service,'private-sheet');
  assert.equal(records.Overview.length,1);assert.equal(records.Revenue[0].currency,'INR');
  assert.ok(f.calls.every(c=>!(c.ranges||[]).some(r=>r.startsWith("'Contacts'!")||r.startsWith("'Customers'!"))));
  const dataCalls=f.calls.flatMap(c=>c.ranges||[]).filter(r=>!r.includes('A1:'));
  assert.ok(dataCalls.every(r=>{const m=r.match(/!([A-Z]+)2:([A-Z]+)1000$/);return m&&m[1]===m[2];}));
  assert.ok(!fields['Automation Logs'].includes('redacted_error'));
  f=fakeProvider(x,{badHeader:'Revenue'});assert.throws(()=>ctx.drRReadProjection(f.service,'private-sheet'),/REPORT_PROJECTION_SCHEMA_MISMATCH/);
});
test('source-only scheduled operation disabled by default; owner report stores redacted result',()=>{
  let x=baseline();let f=fakeRuntime(x);assert.equal(ctx.drDailyReport().status,'NOT_CONFIGURED');assert.equal(f.provider.calls.length,0);assert.equal(f.writes,0);
  f=fakeRuntime(x,{DR_REPORT_ENABLED:'true',DR_PROJECTION_WORKBOOK_ID:'private-workbook'});const r=ctx.drDailyReport();assert.equal(r.status,'OBSERVED_PROJECTION');assert.equal(f.writes,1);
  assert.ok(f.state.DR_REPORT_LAST_SUMMARY&&!f.state.DR_REPORT_LAST_SUMMARY.includes('private-workbook'));
  assert.equal(ctx.drReadLatestDailyReport().status,'OBSERVED_PROJECTION');assert.equal(f.created,0);
});
test('failed latest provider run preserves prior report and redacts exception details',()=>{
  const prior=JSON.stringify(report(baseline()));
  const f=fakeRuntime(baseline(),{DR_REPORT_ENABLED:'true',DR_PROJECTION_WORKBOOK_ID:'private-workbook',DR_REPORT_LAST_SUMMARY:prior},{fail:true});
  const r=ctx.drDailyReport();assert.equal(r.status,'BLOCKED');assert.equal(f.state.DR_REPORT_LAST_SUMMARY,prior);assert.ok(!JSON.stringify(r).includes('SECRET'));
  const latest=ctx.drReadLatestDailyReport();assert.equal(latest.status,'BLOCKED');assert.equal(latest.latestAttempt.reason,'REPORT_PROVIDER_FAILURE');
});
test('manual trigger source requires explicit flag, mock installs exactly once without claiming existing cadence',()=>{
  let f=fakeRuntime(empty(),{DR_REPORT_ENABLED:'true'});assert.equal(ctx.drInstallDailyReportTrigger().status,'NOT_CONFIGURED');assert.equal(f.created,0);
  f=fakeRuntime(empty(),{DR_REPORT_ENABLED:'true',DR_REPORT_TRIGGER_ALLOWED:'true'});assert.equal(ctx.drInstallDailyReportTrigger().status,'CREATED');assert.equal(f.created,1);
  assert.equal(ctx.drInstallDailyReportTrigger().status,'EXISTS_UNVERIFIED_SCHEDULE');assert.equal(f.created,1);
  f=fakeRuntime(empty(),{DR_REPORT_ENABLED:'true',DR_REPORT_TRIGGER_ALLOWED:'true'},{existingTriggers:2});assert.equal(ctx.drInstallDailyReportTrigger().status,'BLOCKED');assert.equal(f.created,0);
});

test('nonzero observed aggregates without corresponding projected rows remain visibly partial',()=>{
  const x=baseline();x.Overview[0].accepted_leads=2;x.Overview[0].paid_orders=1;x.Overview[0].gross_minor=1000;x.Revenue[0].gross_collected_minor=1000;
  const r=report(x);assert.equal(r.observed.leads.comparison,'MISSING_LEAD_PROJECTION');
  assert.equal(r.observed.paymentIntegrity.crossSourcePresence,'MISSING_PAYMENT_PROJECTION');
  assert.equal(r.status,'PARTIAL_OR_REVIEW');assert.equal(r.revenue.groups[0].minorUnits.gross_collected_minor.value,1000);
  assert.equal(r.providerAcceptanceVerified,false);
});
