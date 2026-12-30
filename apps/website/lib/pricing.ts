import registry from "./pricing.json";
import {calculateTenure} from "./tenure.mjs";
export const pricing=registry;
export const money=(amount:number)=>"₹"+amount.toLocaleString("en-IN",{maximumFractionDigits:2});
export const tenureQuote=(monthly:number,months:number)=>calculateTenure(monthly,months,pricing.tenureDiscounts);
export function proposalHref(subject:string,body:string){return "mailto:digiriseindia@gmail.com?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body)}
export function planInquiry(plan:typeof pricing.plans[number],months:number){const q=tenureQuote(plan.price,months);return proposalHref("DigiRise proposal — "+plan.name,["Plan: "+plan.name,"Standard monthly fee: "+money(plan.price),"Engagement: "+months+" month(s)","Standard engagement value: "+money(q.original),"Tenure savings: "+money(q.savings)+" ("+q.percent+"%)","Discounted engagement total: "+money(q.total),"Average monthly fee: "+money(q.averageMonthly),"Monthly advance billing; fixed-term commitment, rounding/payment schedule and early exit terms to be agreed in writing.","Please confirm delivery capacity, scope, applicable taxes and external costs."].join("\n"))}
