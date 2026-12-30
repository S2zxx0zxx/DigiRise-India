import registry from "./pricing.json";
export const pricing=registry;
export const money=(amount:number)=>"₹"+amount.toLocaleString("en-IN");
export function proposalHref(subject:string,body:string){return "mailto:digiriseindia@gmail.com?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body)}
export function planInquiry(plan:typeof pricing.plans[number],months:number){return proposalHref("DigiRise proposal — "+plan.name,["Plan: "+plan.name,"Monthly fee: "+money(plan.price),"Engagement: "+months+" month(s)","Indicative engagement value: "+money(plan.price*months),"Please confirm delivery capacity, scope, applicable taxes and external costs."].join("\n"))}
