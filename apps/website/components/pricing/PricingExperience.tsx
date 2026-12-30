
"use client";
// Pricing composition adapted from MIT Velora UI pricing page; mobile selection inspired by FinCoPilot.
// Source/license provenance: THIRD-PARTY-NOTICES.md. No paid components or FinCo billing code.
import {useState,type KeyboardEvent} from "react";
import Logo from "@/components/Logo";
import {pricing,money,planInquiry,proposalHref} from "@/lib/pricing";
const allPlans=[...pricing.plans,pricing.essentials];
const palette=["#819b7e","#8ba6cf","#a08bc9","#c4a56b","#cb91ad","#72a8a5"];
type Plan=typeof allPlans[number];
function Arrow(){return <span aria-hidden="true">↗</span>}
function Check(){return <span className="drp-check" aria-hidden="true">✓</span>}
// SpaceUI-style segmented plan picker, adapted from the inspected FinCoPilot UX.
// Native buttons and CSS avoid importing FinCoPilot billing or additional UI dependencies.
function PlanTabs({selectedId,onSelect}:{selectedId:string;onSelect:(id:string)=>void}){
 function keyNavigation(event:KeyboardEvent<HTMLButtonElement>,i:number){
  const count=pricing.plans.length;
  const next=event.key==="ArrowRight"?(i+1)%count:event.key==="ArrowLeft"?(i+count-1)%count:event.key==="Home"?0:event.key==="End"?count-1:-1;
  if(next<0)return;
  event.preventDefault();
  onSelect(pricing.plans[next].id);
  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
 }
 return <div className="drp-mobile-choice"><div className="drp-plan-tabs" role="tablist" aria-label="Choose a pricing plan">{pricing.plans.map((p,i)=><button key={p.id} id={"tab-"+p.id} type="button" role="tab" aria-selected={p.id===selectedId} aria-controls={"panel-"+p.id} tabIndex={p.id===selectedId?0:-1} onClick={()=>onSelect(p.id)} onKeyDown={e=>keyNavigation(e,i)}>{p.name}</button>)}</div></div>
}
function CardTick(){return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>}
function PlanCard({plan,selected,onSelect,months}:{plan:Plan;selected:boolean;onSelect:()=>void;months:number}){
return <article id={"panel-"+plan.id} className={"drp-plan drp-"+plan.id} data-selected={selected} aria-labelledby={"plan-"+plan.id}>
<div className="drp-plan-top"><span className="drp-plan-eyebrow">{plan.tag}</span>{plan.id==="growth"&&<span className="drp-recommended">Recommended</span>}</div>
<h2 id={"plan-"+plan.id}>{plan.name}</h2>
<p className="drp-price"><strong>{money(plan.price)}</strong><small>/ month</small></p>
<p className="drp-plan-desc">{plan.desc}</p>
<button className="drp-button drp-select" type="button" aria-pressed={selected} onClick={onSelect}>{selected?("Selected: "+plan.name):("Select "+plan.name)} <Arrow/></button><noscript><a className="drp-button drp-secondary" href={planInquiry(plan,months)}>Request {plan.name} <Arrow/></a></noscript>
<hr className="drp-plan-separator"/>
<ul>{plan.features.map(f=><li key={f}><CardTick/><span>{f}</span></li>)}</ul>
<p className="drp-fine">{months===1?"Monthly advance billing":money(plan.price*months)+" over "+months+" months · billed monthly"}. Taxes and external costs extra.</p>
{plan.id==="foundation"&&<details className="drp-essentials"><summary>Need something smaller? <span aria-hidden="true">+</span></summary><h3>{pricing.essentials.name}</h3><strong>{money(pricing.essentials.price)} / month</strong><p>{pricing.essentials.desc}</p><a className="drp-button drp-secondary" href={planInquiry(pricing.essentials,months)}>Request Essentials <Arrow/></a></details>}
</article>}
export default function PricingExperience(){
const [months,setMonths]=useState(3);
const [selectedId,setSelectedId]=useState("growth");
const [allocationId,setAllocationId]=useState("growth");
const [limit,setLimit]=useState(12);
const [wing,setWing]=useState("All");
const [query,setQuery]=useState("");
const [items,setItems]=useState<string[]>([]);
const [budget,setBudget]=useState("50000");
const [goal,setGoal]=useState("growth");
const plan=pricing.plans.find(p=>p.id===selectedId)||pricing.plans[1];
const allocationPlan=allPlans.find(p=>p.id===allocationId)||pricing.plans[1];
const index=pricing.plans.findIndex(p=>p.id===selectedId);
const selectedServices=pricing.catalog.filter(s=>items.includes(s.id));
const visible=pricing.catalog.filter(s=>(wing==="All"||s.wing===wing)&&s.name.toLowerCase().includes(query.trim().toLowerCase()));
const recurring=selectedServices.filter(s=>s.unit==="month").reduce((n,s)=>n+s.price,0);
const oneTime=selectedServices.filter(s=>s.unit!=="month").reduce((n,s)=>n+s.price,0);
const desired=goal==="presence"&&Number(budget)<pricing.plans[0].price?pricing.essentials:goal==="presence"?pricing.plans[0]:goal==="growth"?pricing.plans[1]:goal==="scale"?pricing.plans[2]:pricing.plans[3];
const recommendation=Number(budget)>=desired.price?desired:undefined;
const customHref=proposalHref("DigiRise individual service proposal",["Selected services (starting prices; one unit each):",...selectedServices.map(s=>s.name+" — "+money(s.price)+" / "+s.unit),"Monthly starting subtotal: "+money(recurring),"One-time / per-unit starting subtotal: "+money(oneTime),"Please confirm scope, availability, taxes and external costs."].join("\n"));
return <div className="drp">
<a className="nexto-skip" href="#pricing-main">Skip to content</a>
<header className="drp-nav"><div className="drp-container drp-nav-inner"><Logo/><nav aria-label="Pricing navigation"><a href="/#solutions">Services</a><a href="/#showcase">Work</a><a aria-current="page" href="/pricing/">Pricing</a></nav><a className="drp-button drp-secondary drp-help" href="/#contact">Let's connect <Arrow/></a></div></header>
<main id="pricing-main" className="drp-container">
<section className="drp-hero"><span className="drp-eyebrow"><span aria-hidden="true">✦</span> INVEST IN GROWTH</span><h1>Premium expertise.<br/><em>Clear commitments.</em></h1><p>One creative and technology partner, built around your next stage of growth. Choose the right engagement — not a discounted version of your ambitions.</p>
<fieldset className="drp-tenure"><legend>Engagement duration</legend><div>{pricing.tenures.map(n=><label key={n}><input type="radio" name="tenure" value={n} checked={months===n} onChange={()=>setMonths(n)}/><span>{n} {n===1?"month":"months"}</span></label>)}</div></fieldset>
<p className="drp-fine">Same monthly fee at every tenure · Monthly advance billing · Applicable taxes and external expenses extra</p></section>
<PlanTabs selectedId={selectedId} onSelect={setSelectedId}/>
<section className="drp-grid" aria-label="Four monthly plans">{pricing.plans.map(p=><PlanCard key={p.id} plan={p} selected={p.id===selectedId} onSelect={()=>setSelectedId(p.id)} months={months}/>)}</section>
<section className="drp-summary" aria-labelledby="selection-heading"><div><span className="drp-eyebrow">YOUR SELECTED PLAN</span><h2 id="selection-heading">{plan.name} <span>{money(plan.price)} / mo</span></h2><p>{months} {months===1?"month":"months"} · {money(plan.price*months)} total before taxes and external costs.</p></div><div><a className="drp-button" href={planInquiry(plan,months)}>Request a proposal <Arrow/></a><p className="drp-fine">Opens an email draft. No payment or automatic submission.</p></div></section>
<section id="compare" className="drp-section"><div className="drp-heading"><span className="drp-eyebrow">THE DETAILS</span><h2>Compare every allowance.</h2><p>Monthly scope by business wing. Choose a plan, then confirm the delivery scope in your proposal.</p></div>
<div className="drp-compare-control"><label htmlFor="compare-plan">Plan for mobile comparison</label><select id="compare-plan" value={selectedId} onChange={e=>setSelectedId(e.target.value)}>{pricing.plans.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></div>
<div className="drp-compare">{pricing.matrix.map((group,i)=><details key={group.wing} open={i===0}><summary>{group.wing}<span>{group.rows.length} allowances <b aria-hidden="true">+</b></span></summary><div className="drp-table-wrap" tabIndex={0} role="region" aria-label={group.wing+" plan comparison"}><table><thead><tr><th scope="col">Monthly allowance</th>{pricing.plans.map(p=><th scope="col" key={p.id}>{p.name}</th>)}</tr></thead><tbody>{group.rows.map(row=><tr key={row[0]}><th scope="row">{row[0]}</th>{row.slice(1).map((v,j)=><td key={j}>{v==="Included"?<><Check/><span className="drp-sr">Included</span></>:v==="—"?<span aria-label="Not included">—</span>:v}</td>)}</tr>)}</tbody></table></div><dl className="drp-mobile-detail">{group.rows.map(row=><div key={row[0]}><dt>{row[0]}</dt><dd>{row[(index<0?0:index)+1]}</dd></div>)}</dl></details>)}</div>
<div className="drp-note"><strong>Scope matters.</strong> Ad budgets are client-funded. Creative adaptations use approved assets; reels use supplied footage. Motion and 3D work use agreed creative capacity. Website product updates and experiments count within technical hours. New builds and automation setup are separate. Existing compatible workflows only. “By scope” is not an automatic inclusion. Response targets apply during business hours. No guaranteed outcomes.</div></section>
<section id="investment" className="drp-section"><div className="drp-heading"><span className="drp-eyebrow">SIX BUSINESS WINGS</span><h2>See where your investment goes.</h2><p>Indicative allocation across capabilities, separate from the deliverable comparison.</p></div><div className="drp-invest"><div><label htmlFor="allocation-plan">Investment breakdown</label><select id="allocation-plan" value={allocationId} onChange={e=>setAllocationId(e.target.value)}>{allPlans.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><p className="drp-invest-price">{money(allocationPlan.price)}<small>/ month</small></p><div className="drp-allocation-bar" role="img" aria-label="Allocation shown in the list below">{allocationPlan.allocation.map((v,i)=>v>0&&<span key={i} style={{flex:v,background:palette[i]}}/>)}</div><p className="drp-fine">Indicative service allocation, not a cash wallet or refundable balance.</p></div><dl>{pricing.wings.map((w,i)=><div key={w}><dt><i style={{background:palette[i]}}/>{w}</dt><dd>{money(allocationPlan.allocation[i])}<small>{Math.round(allocationPlan.allocation[i]/allocationPlan.price*100)}%</small></dd></div>)}</dl></div></section>
<section id="services-catalog" className="drp-section"><div className="drp-heading"><span className="drp-eyebrow">INDIVIDUAL SERVICES</span><h2>Build your own service stack.</h2><p>60 service options across six wings. Starting rates; availability and exact scope must be confirmed. No automatic checkout.</p></div>
<div className="drp-catalog-controls"><label htmlFor="service-wing">Business wing<select id="service-wing" value={wing} onChange={e=>{setWing(e.target.value);setLimit(12)}}>{["All",...pricing.wings].map(w=><option key={w}>{w}</option>)}</select></label><label htmlFor="service-search">Search services<input id="service-search" type="search" placeholder="Website, SEO, AI…" value={query} onChange={e=>{setQuery(e.target.value);setLimit(12)}}/></label></div>
<p className="drp-fine" role="status">{visible.length} services · {items.length} selected</p>
<div className="drp-catalog">{visible.slice(0,limit).map(s=><article className="drp-service" key={s.id}><div><span className="drp-eyebrow">{s.wing}</span><h3>{s.name}</h3><p>From <strong>{money(s.price)}</strong> / {s.unit}</p></div><button type="button" className="drp-add" aria-pressed={items.includes(s.id)} aria-label={(items.includes(s.id)?"Remove ":"Add ")+s.name} onClick={()=>setItems(prev=>prev.includes(s.id)?prev.filter(id=>id!==s.id):[...prev,s.id])}>{items.includes(s.id)?"✓":"+"}</button></article>)}</div>
{visible.length>limit&&<div className="drp-more"><button type="button" className="drp-button drp-secondary" onClick={()=>setLimit(v=>v+12)}>Show more services <span aria-hidden="true">↓</span></button><span className="drp-fine">Showing {Math.min(limit,visible.length)} of {visible.length}</span></div>}
{!visible.length&&<p className="drp-note">No matching services. Change the search or business wing.</p>}
<div className="drp-quote"><div><h3>Your indicative estimate</h3><p>{items.length} selected · one unit per service · starting prices</p>{selectedServices.length>0&&<ul>{selectedServices.map(s=><li key={s.id}>{s.name} <button type="button" aria-label={"Remove selected "+s.name} onClick={()=>setItems(p=>p.filter(id=>id!==s.id))}>×</button></li>)}</ul>}</div><div><p>Monthly: <strong>{money(recurring)}</strong></p><p>One-time / per-unit: <strong>{money(oneTime)}</strong></p>{items.length>0?<a className="drp-button" href={customHref}>Request custom quote <Arrow/></a>:<p className="drp-fine">Select a service to prepare your quote.</p>}</div></div>
<p className="drp-fine">No combined-service discount assumed. Additional units, production costs, software and taxes are separate. Urgent work may carry a 30–50% surcharge where feasible.</p></section>
<section className="drp-section" id="fit"><div className="drp-heading"><span className="drp-eyebrow">FIND YOUR FIT</span><h2>Start with the right scope.</h2></div><div className="drp-fit"><div><label htmlFor="goal">Primary goal<select id="goal" value={goal} onChange={e=>setGoal(e.target.value)}><option value="presence">Establish a digital presence</option><option value="growth">Connected growth and automation</option><option value="scale">Multi-channel or e-commerce scale</option><option value="max">Integrated strategic partnership</option></select></label><label htmlFor="budget">Monthly agency budget<select id="budget" value={budget} onChange={e=>setBudget(e.target.value)}>{[8999,25000,50000,75000,110000].map(v=><option key={v} value={v}>{money(v)}</option>)}</select></label></div><div className="drp-fit-result" aria-live="polite"><span className="drp-eyebrow">SCOPE RECOMMENDATION</span><h3>{recommendation?recommendation.name:"Discuss a narrower scope"}</h3><p>{recommendation?recommendation.desc:"The selected budget does not cover the full goal. Consider Essentials, a smaller project, or a phased proposal. We do not reduce rates or promise the same scope for less."}</p>{recommendation?<a href={planInquiry(recommendation,months)} className="drp-button">Discuss {recommendation.name} <Arrow/></a>:<a className="drp-button drp-secondary" href={proposalHref("DigiRise scoped proposal","Please discuss a suitable scope for my budget: "+money(Number(budget)))}>Discuss scope <Arrow/></a>}</div></div></section>
<section className="drp-section" aria-labelledby="project-rates"><div className="drp-heading"><span className="drp-eyebrow">PROJECTS &amp; ADD-ONS</span><h2 id="project-rates">Build once. Improve continuously.</h2><p>New builds are separate projects; add-ons extend a clearly agreed scope at the catalog rates.</p></div><div className="drp-projects">{["Five-page Business Website","Complete Brand Identity","Website AI Chatbot","Shopify Store Development","Five-Reel Editing Pack","3D Product Rendering"].map(name=>{const service=pricing.catalog.find(s=>s.name===name);return service&&<article key={service.id}><span className="drp-eyebrow">{service.wing}</span><h3>{service.name}</h3><p>From <strong>{money(service.price)}</strong> / {service.unit}</p><a className="drp-button drp-secondary" href={proposalHref("DigiRise project quote — "+service.name,"Please confirm a scope for "+service.name+" at the published starting rate of "+money(service.price)+".")}>Request scope <Arrow/></a></article>})}</div><div className="drp-note"><strong>Commercial terms:</strong> Monthly advance billing; project milestone payments 50% / 30% / 20% by agreement. Additional work needs a written change order. No automatic capacity rollover or price discounts. Third-party expenses and applicable taxes extra. Existing signed agreements remain unchanged.</div></section>
<section className="drp-section drp-work"><div className="drp-heading"><span className="drp-eyebrow">SELECTED WORK</span><h2>Explore the work behind the offer.</h2><p>See DigiRise’s published project previews and case studies.</p></div><a className="drp-button drp-secondary" href="/#showcase">Explore our portfolio <Arrow/></a></section>
<section className="drp-section drp-faq" id="pricing-faq"><div className="drp-heading"><span className="drp-eyebrow">GOOD QUESTIONS</span><h2>Straight answers.</h2><p>Clear terms before you commit.</p></div><div>{pricing.faqs.map(([q,a])=><details key={q}><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div></section>
<section className="drp-final"><div><span className="drp-eyebrow">LET'S BUILD</span><h2>Premium work.<br/>No guesswork.</h2><p>Tell us what matters most. We will confirm a tailored scope before any commitment.</p></div><a className="drp-button" href="/#contact">Talk to DigiRise <Arrow/></a></section>
</main><footer className="drp-container drp-footer"><Logo/><span>© 2026 DigiRise India · Prices in INR</span><nav aria-label="Footer"><a href="/">Home</a><a href="/blog/">Resources</a><a href="/#contact">Contact</a></nav></footer>
</div>}
