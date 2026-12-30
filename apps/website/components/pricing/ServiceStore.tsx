"use client";
import {useEffect,useRef,useState} from "react";
import {pricing,money,proposalHref} from "@/lib/pricing";
import copy from "@/lib/service-store-copy.json";
import {Card} from "./spaceui/pricing-card";
type Service=typeof pricing.catalog[number];
const descriptions:Record<string,string>=copy;
const categories=["All",...pricing.wings];
const ordered=pricing.wings.flatMap(w=>pricing.catalog.filter(s=>s.wing===w));
const featured=Array.from({length:14},(_,i)=>pricing.wings.map(w=>ordered.filter(s=>s.wing===w)[i]).filter(Boolean)).flat();
function Bag(){return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16l1 14H3L4 7Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></svg>}
const photoServiceIds=new Set<string>(["s1-1","s1-2","s2-1","s2-2","s3-1","s3-2","s4-1","s4-2","s5-1","s5-2","s6-1","s6-2"]);
function Visual({service}:{service:Service}){
 if(photoServiceIds.has(service.id))return <div className="store-art store-art--photo" data-wing={service.wing} aria-hidden="true"><img src={`/assets/service-store/${service.id}.webp`} width={528} height={240} alt="" loading="eager" decoding="async"/></div>;
 const n=pricing.wings.indexOf(service.wing);
 const variants=["#7563ba","#4377ad","#7854b4","#927137","#b06388","#448a85"];
 const color=variants[n]||variants[0];
 return <div className="store-art" data-wing={service.wing} aria-hidden="true"><span className="store-art-index">{service.wing.toUpperCase()} / {service.id.split("-")[1].padStart(2,"0")}</span><svg viewBox="0 0 240 112" fill="none" xmlns="http://www.w3.org/2000/svg"><g stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
 <circle cx="120" cy="57" r="49" opacity=".14"/><circle cx="120" cy="57" r="35" opacity=".16"/><path d="M52 57h136M120 8v98" opacity=".14" strokeDasharray="3 5"/>
 {n===0?<><rect x="78" y="25" width="84" height="64" rx="9" fill="white" fillOpacity=".8"/><path d="M88 73l18-17 13 8 26-25m-13 0h13v13"/><path d="M89 79h62" opacity=".3"/><circle cx="151" cy="32" r="4" fill={color}/></>:n===1?<><rect x="70" y="25" width="100" height="66" rx="8" fill="white" fillOpacity=".85"/><path d="M70 39h100M80 32h2m5 0h2m5 0h2"/><path d="m107 52-13 12 13 12m26-24 13 12-13 12m-10-26-6 28"/></>:n===2?<><rect x="96" y="36" width="48" height="42" rx="11" fill="white" fillOpacity=".9"/><path d="M120 36V21m0 57v13M96 57H77m67 0h19"/><circle cx="120" cy="17" r="4" fill={color}/><circle cx="73" cy="57" r="4"/><circle cx="167" cy="57" r="4"/><circle cx="120" cy="95" r="4"/><path d="M109 56h22m-11-11v22"/></>:n===3?<><rect x="76" y="26" width="88" height="63" rx="8" fill="white" fillOpacity=".85"/><path d="M89 77V61h12v16zm20 0V48h12v29zm20 0V39h12v38z" fill={color} fillOpacity=".18"/><path d="M89 82h64"/></>:n===4?<><rect x="83" y="27" width="74" height="59" rx="9" fill="white" fillOpacity=".85"/><circle cx="110" cy="45" r="7" fill={color} fillOpacity=".2"/><path d="m92 76 20-19 12 11 12-16 12 24z" fill={color} fillOpacity=".18"/><path d="m159 27 12-9m-2 19 14-3"/></>:<><circle cx="97" cy="45" r="13" fill="white" fillOpacity=".9"/><circle cx="143" cy="45" r="13" fill="white" fillOpacity=".9"/><path d="M77 84c0-17 9-24 20-24s20 7 20 24m6 0c0-17 9-24 20-24s20 7 20 24M110 45h20"/></>}
 <path d="M41 24h9m-4-4v9M190 89h9m-4-4v9" opacity=".6"/></g></svg><span className="store-art-label">DigiRise {service.wing}</span></div>
}
export default function ServiceStore(){
 const [wing,setWing]=useState("All"),[query,setQuery]=useState(""),[limit,setLimit]=useState(12),[items,setItems]=useState<string[]>([]),[ready,setReady]=useState(false);
 const drawer=useRef<HTMLDialogElement>(null),cartButton=useRef<HTMLButtonElement>(null);
 useEffect(()=>{try{const raw=JSON.parse(localStorage.getItem("digirise-service-cart-v1")||"[]");if(Array.isArray(raw))setItems([...new Set(raw.filter((id):id is string=>typeof id==="string"&&pricing.catalog.some(s=>s.id===id)))]);}catch{}setReady(true)},[]);
 useEffect(()=>{if(ready)try{localStorage.setItem("digirise-service-cart-v1",JSON.stringify(items))}catch{}},[items,ready]);
 const visible=featured.filter(s=>(wing==="All"||s.wing===wing)&&(s.name+" "+s.wing+" "+descriptions[s.id]).toLowerCase().includes(query.trim().toLowerCase()));
 const selected=pricing.catalog.filter(s=>items.includes(s.id));
 const recurring=selected.filter(s=>s.unit==="month").reduce((n,s)=>n+s.price,0),oneTime=selected.filter(s=>s.unit!=="month").reduce((n,s)=>n+s.price,0);
 const href=proposalHref("DigiRise individual service proposal",["Selected services (starting prices; one unit each):",...selected.map(s=>s.name+" — "+money(s.price)+" / "+s.unit),"Monthly starting subtotal: "+money(recurring),"One-time / per-unit starting subtotal: "+money(oneTime),"Please confirm scope, availability, taxes and external costs."].join("\n"));
 function choose(w:string){setWing(w);setLimit(12)}
 function openCart(){drawer.current?.showModal()}
 function toggle(id:string){setItems(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id])}
 function closeCart(){drawer.current?.close()}
 return <section id="services-catalog" className="drp-section drp-store" aria-labelledby="store-title">
 <div className="store-hero-dark">
 <div className="store-heading"><div><span className="drp-eyebrow">INDIVIDUAL SERVICES · SERVICE STORE</span><h2 id="store-title">Build your own service stack.</h2><p>Pick the expertise your business needs. Add services to your cart and request a personalized proposal.</p></div><button ref={cartButton} type="button" className="store-cart-button" onClick={openCart}><Bag/> View cart <span>{items.length}</span></button></div>
 <div className="store-steps"><span><b>01</b> Discover services</span><span><b>02</b> Add to your cart</span><span><b>03</b> Request a proposal</span></div>
 </div>
 <div className="store-controls"><label htmlFor="service-search">Find your next service<input id="service-search" type="search" placeholder="Search websites, marketing, AI…" value={query} onChange={e=>{setQuery(e.target.value);setLimit(12)}}/></label><label htmlFor="service-wing" className="store-select-label">Business wing<select id="service-wing" value={wing} onChange={e=>choose(e.target.value)}>{categories.map(w=><option key={w}>{w}</option>)}</select></label></div>
 <div className="store-categories" role="group" aria-label="Browse service categories">{categories.map(w=><button key={w} type="button" aria-pressed={wing===w} onClick={()=>choose(w)}>{w==="All"?"All services":w}<span>{w==="All"?pricing.catalog.length:pricing.catalog.filter(s=>s.wing===w).length}</span></button>)}</div>
 <p className="store-count" role="status">{visible.length} services available to explore · {items.length} in your cart</p>
 <div className="drp-catalog store-grid">{visible.slice(0,limit).map(s=><Card render={<article/>} className="drp-service store-card" key={s.id}><Visual service={s}/><div className="store-card-body"><span className="store-billing">{s.unit==="month"?"Monthly service":s.unit==="project"?"One-time project":"Per "+s.unit}</span><h3>{s.name}</h3><p className="store-description">{descriptions[s.id]}</p><div className="store-price"><span>Starting from</span><strong>{money(s.price)}</strong><small>/ {s.unit}</small></div><button type="button" className="store-add" aria-pressed={items.includes(s.id)} aria-label={(items.includes(s.id)?"Remove ":"Add ")+s.name} onClick={()=>toggle(s.id)}>{items.includes(s.id)?<>✓ Added · Remove</>:<><Bag/> Add to cart</>}</button></div></Card>)}</div>
 {visible.length>limit&&<div className="drp-more"><button type="button" className="drp-button drp-secondary" onClick={()=>setLimit(v=>v+12)}>Show more services ↓</button><span className="drp-fine">Showing {Math.min(limit,visible.length)} of {visible.length}</span></div>}
 {!visible.length&&<div className="drp-note">No matching services. <button type="button" onClick={()=>{choose("All");setQuery("")}}>Clear filters</button></div>}
 <div className="drp-quote store-summary"><div><Bag/><h3>Your service cart</h3><p>{items.length?items.length+" selected · review your estimate":"Create a custom stack by adding services above."}</p></div><div><p>Monthly starting subtotal: <strong>{money(recurring)}</strong></p><p>One-time / per-unit: <strong>{money(oneTime)}</strong></p><button type="button" className="drp-button" onClick={openCart}>Review cart ({items.length}) ↗</button></div></div>
 <p className="drp-fine">Starting prices, one unit per selected service. Scope and availability confirmed by proposal. Taxes, software, advertising and other external costs extra. Managed-plan tenure savings do not apply to individual services. No payment is collected here.</p>
 {items.length>0&&<div className="store-floating"><div><Bag/><span>{items.length} {items.length===1?"service":"services"} selected</span></div><button type="button" onClick={openCart}>View cart ↗</button></div>}
 <dialog ref={drawer} className="store-drawer" aria-labelledby="cart-title" onClose={()=>cartButton.current?.focus()}><div className="store-drawer-header"><div><span className="drp-eyebrow">YOUR CUSTOM STACK</span><h2 id="cart-title">Service cart ({items.length})</h2></div><button type="button" aria-label="Close cart" onClick={closeCart}>×</button></div><div className="store-drawer-items">{selected.length?selected.map(s=><article key={s.id}><div><span className="store-billing">{s.wing} · {s.unit}</span><h3>{s.name}</h3><strong>{money(s.price)}</strong></div><button type="button" aria-label={"Remove selected "+s.name} onClick={()=>toggle(s.id)}>Remove</button></article>):<div className="store-empty"><Bag/><h3>Your cart is empty</h3><p>Choose services to build your custom proposal.</p><button className="drp-button drp-secondary" type="button" onClick={closeCart}>Explore services</button></div>}</div><div className="store-drawer-footer"><p>Monthly starting subtotal <strong>{money(recurring)}</strong></p><p>One-time / per-unit starting subtotal <strong>{money(oneTime)}</strong></p><p className="drp-fine">One unit per service. Final scope, timing and costs confirmed in writing.</p>{selected.length>0&&<a className="drp-button" href={href}>Request custom quote ↗</a>}<p className="drp-fine">Opens your email app. No order is placed or payment taken.</p></div></dialog>
 <noscript><p className="drp-note">Enable JavaScript to build a service cart, or <a href="mailto:digiriseindia@gmail.com?subject=DigiRise%20service%20inquiry">email DigiRise</a> for a proposal.</p></noscript>
 </section>
}
