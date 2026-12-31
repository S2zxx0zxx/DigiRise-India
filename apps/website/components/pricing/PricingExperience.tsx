
"use client";
import PrivacyNoticeLink from "@/components/PrivacyNoticeLink";
// Pricing composition adapted from MIT Velora UI pricing page; mobile selection inspired by FinCoPilot.
// Source/license provenance: THIRD-PARTY-NOTICES.md. No paid components or FinCo billing code.
import {useState,type MouseEvent} from "react";
import QuoteDialog,{type QuoteRequest} from "@/components/intake/QuoteDialog";
import {intakeConfig} from "@/lib/intake";
import {Card} from "./spaceui/pricing-card";
import {Tabs,TabsList,TabsTab,TabsPanel} from "./spaceui/pricing-tabs";
import {Badge} from "./spaceui/pricing-badge";
import {Separator} from "./spaceui/pricing-separator";
import Logo from "@/components/Logo";
import ServiceStore from "./ServiceStore";
import PaymentJourney from "./PaymentJourney";
import CommunicationOptions from "@/components/contact/CommunicationOptions";
import {track} from "@/lib/measurement.mjs";
import {pricing,money,planInquiry,proposalHref,tenureQuote} from "@/lib/pricing";
const allPlans=[...pricing.plans,pricing.essentials];
const palette=["#819b7e","#8ba6cf","#a08bc9","#c4a56b","#cb91ad","#72a8a5"];
type Plan=typeof allPlans[number];
function Arrow(){return <span aria-hidden="true">↗</span>}
function Check(){return <span className="drp-check" aria-hidden="true">✓</span>}
function CardTick(){return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>}
function FeatureList({features}:{features:string[]}){return <ul className="drp-value-list">{features.map(feature=>{const [title,...detail]=feature.split(" — ");return <li key={feature}><CardTick/><span><strong>{title}</strong>{detail.length>0&&<span className="drp-feature-detail">{detail.join(" — ")}</span>}</span></li>})}</ul>}
function PlanPrice({monthly,months}:{monthly:number;months:number}){
 const q=tenureQuote(monthly,months);
 return <div className="drp-price-stack" data-months={months}>
 <div key={months} className="drp-price-reveal">
 {q.percent>0&&<div className="drp-original-total"><span>Standard total</span><del aria-label={"Standard total "+money(q.original)}>{money(q.original)}</del></div>}
 <p className="drp-price"><strong className="drp-payable">{money(q.total)}</strong><small>/ {months===1?"month":months+" months"}</small></p>
 {q.percent>0&&<><p className="drp-savings"><span aria-hidden="true">✦</span> Save {money(q.savings)} <span>({q.percent}% off)</span></p><p className="drp-effective">Avg. {money(q.averageMonthly)} / month</p></>}
 </div>
 </div>
}
function PlanCard({plan,selected,onSelect,months,scope,onQuote}:{plan:Plan;selected:boolean;onSelect:()=>void;months:number;scope:string;onQuote:(event:MouseEvent<HTMLAnchorElement>,plan:Plan)=>void}){
return <Card render={<article/>} className={"drp-plan drp-"+plan.id} data-selected={selected} aria-labelledby={scope+"-"+plan.id}>
{/* Odyssey UI Pricing 6 visual pattern, adapted to existing DigiRise plan data and controls. */}
<div className="drp-odyssey-header" data-palette={plan.id}>
 <svg className="drp-odyssey-grain" aria-hidden="true" focusable="false" width="100%" height="100%"><filter id={scope+"-grain-"+plan.id}><feTurbulence type="fractalNoise" baseFrequency=".68" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter={"url(#"+scope+"-grain-"+plan.id+")"}/></svg>
 <div className="drp-odyssey-content">
 <div className="drp-plan-top"><span className="drp-odyssey-orb" aria-hidden="true"><i/><i/></span>{plan.id==="growth"&&<Badge variant="outline" className="drp-recommended">Recommended</Badge>}</div>
 <span className="drp-plan-eyebrow">{plan.tag}</span>
<h2 id={scope+"-"+plan.id}>{plan.name}</h2>
<PlanPrice monthly={plan.price} months={months}/>
<p className="drp-plan-desc">{plan.desc}</p>
<button className="drp-button drp-select" type="button" aria-pressed={selected} onClick={onSelect}>{selected?("Selected: "+plan.name):("Select "+plan.name)} <Arrow/></button><noscript><a className="drp-button drp-secondary" href={planInquiry(plan,months)}>Request {plan.name} <Arrow/></a></noscript>
 </div>
</div>
<Separator className="drp-plan-separator"/>
<p className="drp-included-heading">What your plan includes</p><FeatureList features={plan.features}/>
<p className="drp-fine">{months===1?"Monthly advance billing":months+"-month commitment · billed monthly in advance"}. Taxes and external costs extra.</p>
{plan.id==="foundation"&&<details className="drp-essentials"><summary>Need something smaller? <span aria-hidden="true">+</span></summary><h3>{pricing.essentials.name}</h3><PlanPrice monthly={pricing.essentials.price} months={months}/><p>{pricing.essentials.desc}</p><FeatureList features={pricing.essentials.features}/><p className="drp-fine">Focused social content only. Advertising management, new website development and custom automation are separate.</p><a className="drp-button drp-secondary" href={planInquiry(pricing.essentials,months)} onClick={e=>onQuote(e,pricing.essentials)}>Request Essentials <Arrow/></a></details>}
</Card>}
export default function PricingExperience(){
const [months,setMonths]=useState(1);
const [request,setRequest]=useState<QuoteRequest|null>(null);
function openRequest(event:MouseEvent<HTMLAnchorElement>,next:QuoteRequest){if(intakeConfig){event.preventDefault();setRequest({...next,opener:event.currentTarget})}}
function openPlan(event:MouseEvent<HTMLAnchorElement>,plan:Plan){track("dr_quote_intent",{page:"pricing",id:plan.id,months});openRequest(event,{context:{kind:"plan",planId:plan.id,tenure:months},emailHref:planInquiry(plan,months),summary:plan.name+" · "+months+" month(s). Estimate only; taxes and external costs separate."})}
const [selectedId,setSelectedId]=useState("growth");
const [allocationId,setAllocationId]=useState("growth");
const [budget,setBudget]=useState(String(pricing.plans[1].price));
const [goal,setGoal]=useState("growth");
const plan=pricing.plans.find(p=>p.id===selectedId)||pricing.plans[1];
const allocationPlan=allPlans.find(p=>p.id===allocationId)||pricing.plans[1];
const index=pricing.plans.findIndex(p=>p.id===selectedId);
const desired=goal==="presence"&&Number(budget)*months<tenureQuote(pricing.plans[0].price,months).total?pricing.essentials:goal==="presence"?pricing.plans[0]:goal==="growth"?pricing.plans[1]:goal==="scale"?pricing.plans[2]:pricing.plans[3];
const recommendation=Number(budget)*months>=tenureQuote(desired.price,months).total?desired:undefined;
const selectedQuote=tenureQuote(plan.price,months);
return <div className="drp">
<a className="nexto-skip" href="#pricing-main">Skip to content</a>
<header className="drp-nav"><div className="drp-container drp-nav-inner"><Logo/><nav aria-label="Pricing navigation"><a href="/#solutions">Services</a><a href="/#showcase">Work</a><a aria-current="page" href="/pricing/">Pricing</a></nav><a className="drp-button drp-secondary drp-help" href="/#contact">Let's connect <Arrow/></a></div></header>
<main id="pricing-main" className="drp-container">
<section className="drp-hero"><span className="drp-eyebrow"><span aria-hidden="true">✦</span> INVEST IN GROWTH</span><h1>Premium expertise.<br/><em>Clear commitments.</em></h1><p>One partner for your brand, marketing and technology. Choose the level of ongoing expertise and execution that fits your business.</p>
<fieldset className="drp-tenure"><legend>Engagement duration</legend><div>{pricing.tenures.map(n=><label key={n}><input type="radio" name="tenure" value={n} checked={months===n} onChange={()=>{setMonths(n);track("dr_tenure_selected",{page:"pricing",months:n})}}/><span>{n} {n===1?"month":"months"}{n>1&&<small>Save {tenureQuote(100,n).percent}%</small>}</span></label>)}</div></fieldset>
<p className="drp-tenure-message" key={months}>{months===1?"Flexible monthly engagement at the standard rate.":"Long-term partnership reward — "+selectedQuote.percent+"% savings on your full "+months+"-month engagement."}</p><p className="drp-fine">Monthly advance billing · Discounts require a fixed-term commitment · Taxes and external expenses extra</p><noscript><p className="drp-fine">Standard monthly rates shown. Contact us for the 3, 6 or 12-month engagement savings.</p></noscript></section>
<section className="drp-grid" aria-label="Four monthly plans">{pricing.plans.map(p=><PlanCard key={p.id} scope="desktop-plan" plan={p} selected={p.id===selectedId} onSelect={()=>{setSelectedId(p.id);track("dr_plan_selected",{page:"pricing",id:p.id,months})}} months={months} onQuote={openPlan}/>)}</section>
<Tabs className="drp-space-tabs" value={selectedId} onValueChange={value=>{setSelectedId(String(value));track("dr_plan_selected",{page:"pricing",id:String(value),months})}}><TabsList className="drp-plan-tabs" aria-label="Choose a pricing plan" activateOnFocus>{pricing.plans.map(p=><TabsTab key={p.id} value={p.id}>{p.name}</TabsTab>)}</TabsList>{pricing.plans.map(p=><TabsPanel key={p.id} value={p.id} className="drp-plan-panel" data-current={p.id===selectedId}><PlanCard scope="mobile-plan" plan={p} selected={p.id===selectedId} onSelect={()=>{setSelectedId(p.id);track("dr_plan_selected",{page:"pricing",id:p.id,months})}} months={months} onQuote={openPlan}/></TabsPanel>)}</Tabs>
<Card render={<section/>} className="drp-summary" aria-labelledby="selection-heading"><div><span className="drp-eyebrow">YOUR SELECTED PLAN</span><h2 id="selection-heading">{plan.name}</h2><div aria-live="polite" aria-atomic="true"><PlanPrice monthly={plan.price} months={months}/><p className="drp-fine">{months} {months===1?"month":"months"} · Full engagement total before taxes and external costs. Billed monthly in advance.</p></div></div><div><a className="drp-button" href={planInquiry(plan,months)} onClick={e=>openPlan(e,plan)}>Request a proposal <Arrow/></a><p className="drp-fine">{intakeConfig?"Submit a proposal request for review. No payment is collected.":"Opens an email draft. No payment or automatic submission."}</p></div></Card>
<PaymentJourney/>
<section id="investment" className="drp-section"><div className="drp-heading"><span className="drp-eyebrow">SIX BUSINESS WINGS</span><h2>See where your investment goes.</h2><p>See how your standard monthly agency fee is allocated across our six specialist areas, before tenure savings.</p></div><div className="drp-invest"><div><label htmlFor="allocation-plan">Investment breakdown</label><select id="allocation-plan" value={allocationId} onChange={e=>setAllocationId(e.target.value)}>{allPlans.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><p className="drp-invest-price">{money(allocationPlan.price)}<small>/ month</small></p><div className="drp-allocation-bar" role="img" aria-label="Allocation shown in the list below">{allocationPlan.allocation.map((v,i)=>v>0&&<span key={i} style={{flex:v,background:palette[i]}}/>)}</div><p className="drp-fine">Standard monthly allocation, before any tenure discount. Savings apply to the full engagement, without reducing agreed service quantities. This is not a cash wallet or refundable balance.</p></div><dl>{pricing.wings.map((w,i)=><div key={w}><dt><i style={{background:palette[i]}}/>{w}</dt><dd>{money(allocationPlan.allocation[i])}<small>{Math.round(allocationPlan.allocation[i]/allocationPlan.price*100)}%</small></dd></div>)}</dl></div></section>
<section id="compare" className="drp-section"><div className="drp-heading"><span className="drp-eyebrow">THE DETAILS</span><h2>Compare every allowance.</h2><p>Explore the exact monthly deliverables behind each plan, from marketing and creative work to website care and AI support.</p></div>
<div className="drp-compare-control"><label htmlFor="compare-plan">Plan for mobile comparison</label><select id="compare-plan" value={selectedId} onChange={e=>setSelectedId(e.target.value)}>{pricing.plans.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></div>
<div className="drp-compare">{pricing.matrix.map((group,i)=><details key={group.wing} open={i===0}><summary>{group.wing}<span>{group.rows.length} allowances <b aria-hidden="true">+</b></span></summary><div className="drp-table-wrap" tabIndex={0} role="region" aria-label={group.wing+" plan comparison"}><table><thead><tr><th scope="col">Monthly allowance</th>{pricing.plans.map(p=><th scope="col" key={p.id}>{p.name}</th>)}</tr></thead><tbody>{group.rows.map(row=><tr key={row[0]}><th scope="row">{row[0]}</th>{row.slice(1).map((v,j)=><td key={j}>{v==="Included"?<><Check/><span className="drp-sr">Included</span></>:v==="—"?<span aria-label="Not included">—</span>:v}</td>)}</tr>)}</tbody></table></div><dl className="drp-mobile-detail">{group.rows.map(row=><div key={row[0]}><dt>{row[0]}</dt><dd>{row[(index<0?0:index)+1]}</dd></div>)}</dl></details>)}</div>
<div className="drp-note"><strong>Good to know.</strong> Your monthly fee covers the agreed managed services. Advertising spend, applicable taxes and third-party fees are separate. Reels use your supplied footage; stories and ad variants adapt approved designs. Motion and 3D work share creative capacity. Website updates and conversion experiments count within technical hours. New websites, stores and automation setups are separate projects; workflow support covers compatible existing systems. “By scope” requires proposal confirmation. Response targets apply during business hours; business results are not guaranteed.</div></section>
<ServiceStore/>
<section className="drp-section" id="fit"><div className="drp-heading"><span className="drp-eyebrow">FIND YOUR FIT</span><h2>Start with the right scope.</h2></div><div className="drp-fit"><div><label htmlFor="goal">Primary goal<select id="goal" value={goal} onChange={e=>setGoal(e.target.value)}><option value="presence">Establish a digital presence</option><option value="growth">Connected growth and automation</option><option value="scale">Multi-channel or e-commerce scale</option><option value="max">Integrated strategic partnership</option></select></label><label htmlFor="budget">Monthly agency budget<select id="budget" value={budget} onChange={e=>setBudget(e.target.value)}>{[pricing.essentials.price,...pricing.plans.map(p=>p.price)].map(v=><option key={v} value={v}>{money(v)}</option>)}</select></label></div><div className="drp-fit-result" aria-live="polite"><span className="drp-eyebrow">SCOPE RECOMMENDATION</span><h3>{recommendation?recommendation.name:"Discuss a narrower scope"}</h3><p>{recommendation?recommendation.desc:"We can help you prioritize the services that matter most within your budget. Consider Essentials, an individual project or a phased engagement."}</p>{recommendation?<a href={planInquiry(recommendation,months)} onClick={e=>openPlan(e,recommendation)} className="drp-button">Discuss {recommendation.name} <Arrow/></a>:<a className="drp-button drp-secondary" href={proposalHref("DigiRise scoped proposal","Please discuss a suitable scope for my budget: "+money(Number(budget)))} onClick={e=>openRequest(e,{context:{kind:"quotation",budget:money(Number(budget))},emailHref:e.currentTarget.href,summary:"Discuss a suitable scope within "+money(Number(budget))+" monthly budget."})}>Discuss scope <Arrow/></a>}</div></div></section>
<section className="drp-section" aria-labelledby="project-rates"><div className="drp-heading"><span className="drp-eyebrow">PROJECTS &amp; ADD-ONS</span><h2 id="project-rates">Build once. Improve continuously.</h2><p>New builds are separate projects; add-ons extend a clearly agreed scope at the catalog rates.</p></div><div className="drp-projects">{["Five-page Business Website","Complete Brand Identity","Website AI Chatbot","Shopify Store Development","Five-Reel Editing Pack","3D Product Rendering"].map(name=>{const service=pricing.catalog.find(s=>s.name===name);return service&&<article key={service.id}><span className="drp-eyebrow">{service.wing}</span><h3>{service.name}</h3><p>From <strong>{money(service.price)}</strong> / {service.unit}</p><a className="drp-button drp-secondary" href={proposalHref("DigiRise project quote — "+service.name,"Please confirm a scope for "+service.name+" at the published starting rate of "+money(service.price)+".")} onClick={e=>openRequest(e,{context:{kind:"quotation",serviceIds:[service.id]},emailHref:e.currentTarget.href,summary:service.name+" · starting at "+money(service.price)})}>Request scope <Arrow/></a></article>})}</div><div className="drp-note"><strong>Commercial terms:</strong> Monthly advance billing; project milestone payments 50% / 30% / 20% by agreement. Additional work needs a written change order. No automatic capacity rollover or additional price discounts. Published tenure savings apply only to the agreed fixed-term managed plans. Third-party expenses and applicable taxes extra. Existing signed agreements remain unchanged.</div></section>
<section className="drp-section drp-work"><div className="drp-heading"><span className="drp-eyebrow">SELECTED WORK</span><h2>Explore the work behind the offer.</h2><p>See DigiRise’s published project previews and case studies.</p></div><a className="drp-button drp-secondary" href="/#showcase">Explore our portfolio <Arrow/></a></section>
<section className="drp-section drp-faq" id="pricing-faq"><div className="drp-heading"><span className="drp-eyebrow">GOOD QUESTIONS</span><h2>Straight answers.</h2><p>Clear terms before you commit.</p></div><div>{pricing.faqs.map(([q,a])=><details key={q}><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div></section>
<section className="drp-final"><div><span className="drp-eyebrow">LET'S BUILD</span><h2>Premium work.<br/>No guesswork.</h2><p>Tell us what matters most. We will confirm a tailored scope before any commitment.</p><CommunicationOptions page="pricing" planId={plan.id}/></div><a className="drp-button" href="/#contact">Talk to DigiRise <Arrow/></a></section>
{intakeConfig&&<QuoteDialog request={request} onClose={()=>setRequest(null)}/>}</main><footer className="drp-container drp-footer"><Logo/><span>© 2026 DigiRise India · Prices in INR</span><nav aria-label="Footer"><a href="/">Home</a><a href="/blog/">Resources</a><a href="/#contact">Contact</a><PrivacyNoticeLink/></nav></footer>
</div>}
