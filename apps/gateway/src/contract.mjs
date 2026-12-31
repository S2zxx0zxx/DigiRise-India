import pricing from '../../website/lib/pricing.json' with {type: 'json'};
import {calculateTenure} from '../../website/lib/tenure.mjs';

export const NOTICE_VERSION = 'DR-LEADS-001';
export const ACTION = 'lead_intake';
export const MAX_BODY = 16_384;
const kinds = new Set(['project','contact','audit','plan','cart','quotation','consultation','partner','feedback']);
const keys = new Set(['kind','name','email','phone','company','website','wings','budget','message','planId','tenure','serviceIds','marketingConsent','noticeVersion','turnstileToken']);
const plans = new Map([...pricing.plans, pricing.essentials].map(p => [p.id,p]));
const catalog = new Map(pricing.catalog.map(p => [p.id,p]));
const wings = new Set(pricing.wings);
export class InvalidInput extends Error {}
const invalid = () => { throw new InvalidInput('invalid_input'); };
function field(value, max, required = false) {
  if (value === undefined && !required) return undefined;
  if (typeof value !== 'string' || value.length > max || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(value)) invalid();
  const result = value.trim().normalize('NFC');
  if (result.length > max || (required && !result)) invalid();
  return result || undefined;
}
function ids(value, allowed, cap) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > cap || value.some(x => typeof x !== 'string' || !allowed.has(x)) || new Set(value).size !== value.length) invalid();
  return [...value].sort();
}
export function validateLead(input,{requireTurnstile=true}={}) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(k => !keys.has(k))) invalid();
  if (!kinds.has(input.kind) || input.noticeVersion !== NOTICE_VERSION || typeof input.marketingConsent !== 'boolean') invalid();
  const name=field(input.name,100,true), email=field(input.email,180,true).toLowerCase();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(email) || /[\r\n]/.test(email)) invalid();
  const phone=field(input.phone,32), company=field(input.company,160), website=field(input.website,500), budget=field(input.budget,100), message=field(input.message,1500);
  if (phone && !/^\+?[0-9 ()-]{5,32}$/.test(phone)) invalid();
  if (website) { let url; try {url=new URL(website)} catch {invalid()} if (!['https:','http:'].includes(url.protocol) || !url.hostname || url.username || url.password) invalid(); }
  const selectedWings=ids(input.wings,wings,6), serviceIds=ids(input.serviceIds,catalog,60);
  const planId=field(input.planId,40);
  if (planId !== undefined && !plans.has(planId)) invalid();
  if (input.tenure !== undefined && (!planId || !pricing.tenures.includes(input.tenure))) invalid();
  if (planId && (input.tenure === undefined || serviceIds?.length)) invalid();
  if (input.kind === 'plan' && !planId || input.kind === 'cart' && !serviceIds?.length) invalid();
  if (input.kind === 'project' && !message) invalid();
  const turnstileToken=field(input.turnstileToken,2048,requireTurnstile);
  const data={kind:input.kind,name,email,...(phone?{phone}:{}),...(company?{company}:{}),...(website?{website}:{}),...(selectedWings?{wings:selectedWings}:{}),...(budget?{budget}:{}),...(message?{message}:{}),...(planId?{planId,tenure:input.tenure}:{}),...(serviceIds?{serviceIds}:{}),marketingConsent:input.marketingConsent,noticeVersion:NOTICE_VERSION};
  return {data,turnstileToken};
}
export function estimate(data) {
  const base={catalogVersion:pricing.version,currency:pricing.currency,nonbinding:true,taxesAndExternalCostsExcluded:true};
  if (data.planId) {
    const p=plans.get(data.planId), q=calculateTenure(p.price,data.tenure,pricing.tenureDiscounts);
    return {...base,planId:p.id,months:q.months,discountPercent:q.percent,standardMonthlyMinor:p.price*100,contractSubtotalMinor:q.total*100,savingsMinor:q.savings*100};
  }
  if (data.serviceIds?.length) {
    const items=data.serviceIds.map(id=>{const s=catalog.get(id);return {id:s.id,unit:s.unit,startingPriceMinor:s.price*100}});
    return {...base,items,monthlySubtotalMinor:items.filter(x=>x.unit==='month').reduce((a,x)=>a+x.startingPriceMinor,0),otherSubtotalMinor:items.filter(x=>x.unit!=='month').reduce((a,x)=>a+x.startingPriceMinor,0)};
  }
  return null;
}
export async function readJson(request) {
  const type=request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if(type!=='application/json'||!request.body) invalid();
  const length=request.headers.get('content-length');
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BODY)) invalid();
  const reader=request.body.getReader(); const chunks=[]; let lengthRead=0;
  while(true){const {done,value}=await reader.read();if(done)break;lengthRead+=value.byteLength;if(lengthRead>MAX_BODY){await reader.cancel();invalid()}chunks.push(value)}
  const result=new Uint8Array(lengthRead);let cursor=0;for(const data of chunks){result.set(data,cursor);cursor+=data.length;}
  try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(result));}catch{invalid()}
}
