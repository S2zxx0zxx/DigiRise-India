"use client";
import {useEffect,useRef,useState} from "react";
import GuestRequestForm from "@/components/intake/GuestRequestForm";
import {publicCommunication} from "@/lib/communication-config";
import {whatsappForIntent} from "@/lib/communication.mjs";
import {intakeConfig} from "@/lib/intake";
import {track} from "@/lib/measurement.mjs";
import {pricing,money,proposalHref} from "@/lib/pricing";
import copy from "@/lib/service-store-copy.json";
import {Card} from "./spaceui/pricing-card";
type Service=typeof pricing.catalog[number];
const descriptions:Record<string,string>=copy;
const categories=["All",...pricing.wings];
const ordered=pricing.wings.flatMap(w=>pricing.catalog.filter(s=>s.wing===w));
const featured=Array.from({length:14},(_,i)=>pricing.wings.map(w=>ordered.filter(s=>s.wing===w)[i]).filter(Boolean)).flat();
function Bag(){return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16l1 14H3L4 7Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></svg>}
import photoWidths from "@/lib/service-art-widths.json";
const artWidths:Record<string,number>=photoWidths;
const embeddedBrandIds=new Set<string>(["s1-1","s1-2","s2-1","s2-2","s3-1","s3-2","s4-1","s4-2","s5-1","s5-2","s6-1","s6-2"]);
function Visual({service}:{service:Service}){
 const width=artWidths[service.id];
 const [failed,setFailed]=useState(false);
 const hasEmbeddedBrand=embeddedBrandIds.has(service.id);
 return <div className="store-art store-art--photo" data-wing={service.wing} aria-hidden="true">
 {width&&!failed&&<img src={`/assets/service-store/${service.id}.webp`} width={width} height={width===528?240:180} alt="" loading="eager" decoding="async" fetchPriority="low" onError={()=>setFailed(true)}/>}
 {(!hasEmbeddedBrand||failed||!width)&&<><span className="store-art-index store-photo-index">{service.wing.toUpperCase()} / {service.id.split("-")[1].padStart(2,"0")}</span><span className="store-art-label store-photo-brand"><b>DIGI<span>RISE</span></b> {service.wing}</span></>}
 </div>;
}
export default function ServiceStore(){
 const [wing,setWing]=useState("All"),[query,setQuery]=useState(""),[limit,setLimit]=useState(12),[items,setItems]=useState<string[]>([]),[ready,setReady]=useState(false);
 const [quoting,setQuoting]=useState(false);
 const drawer=useRef<HTMLDialogElement>(null),cartButton=useRef<HTMLButtonElement>(null);
 useEffect(()=>{try{const raw=JSON.parse(localStorage.getItem("digirise-service-cart-v1")||"[]");if(Array.isArray(raw))setItems([...new Set(raw.filter((id):id is string=>typeof id==="string"&&pricing.catalog.some(s=>s.id===id)))]);}catch{}setReady(true)},[]);
 useEffect(()=>{if(ready)try{localStorage.setItem("digirise-service-cart-v1",JSON.stringify(items))}catch{}},[items,ready]);
 const visible=featured.filter(s=>(wing==="All"||s.wing===wing)&&(s.name+" "+s.wing+" "+descriptions[s.id]).toLowerCase().includes(query.trim().toLowerCase()));
 const selected=pricing.catalog.filter(s=>items.includes(s.id));
 const whatsapp=selected.length?whatsappForIntent(publicCommunication.whatsapp,selected.length===1?selected[0].id:"stack"):null;
 const recurring=selected.filter(s=>s.unit==="month").reduce((n,s)=>n+s.price,0),oneTime=selected.filter(s=>s.unit!=="month").reduce((n,s)=>n+s.price,0);
 const href=proposalHref("DigiRise individual service proposal",["Selected services (starting prices; one unit each):",...selected.map(s=>s.name+" — "+money(s.price)+" / "+s.unit),"Monthly starting subtotal: "+money(recurring),"One-time / per-unit starting subtotal: "+money(oneTime),"Please confirm scope, availability, taxes and external costs."].join("\n"));
 function choose(w:string){const measurement={page:"pricing",category:w==="All"?"all":w.toLowerCase()};track("dr_service_filter",measurement);setWing(w);setLimit(12)}
 function openCart(){track("view_cart",{page:"pricing",items:selected});drawer.current?.showModal()}
 function toggle(id:string){setQuoting(false);const service=pricing.catalog.find(s=>s.id===id);if(service)track(items.includes(id)?"remove_from_cart":"add_to_cart",{page:"pricing",items:[service]});setItems(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id])}
 function closeCart(){drawer.current?.close()}
 return <section id="services-catalog" className="drp-section drp-store" aria-labelledby="store-title">
 <div className="store-hero-dark">
 <div className="store-heading"><div><span className="drp-eyebrow">INDIVIDUAL SERVICES · SERVICE STORE</span><h2 id="store-title">Build your own service stack.</h2><p>Pick the expertise your business needs. Add services to your cart and request a personalized proposal.</p></div><button ref={cartButton} type="button" className="store-cart-button" onClick={openCart}><Bag/> View cart <span>{items.length}</span></button></div>
 <div className="store-steps"><span><b>01</b> Discover services</span><span><b>02</b> Add to your cart</span><span><b>03</b> Request a proposal</span></div>
 </div>
 <div className="store-controls"><label htmlFor="service-search">Find your next service<input id="service-search" type="search" placeholder="Search websites, marketing, AI…" value={query} onChange={e=>{setQuery(e.target.value);setLimit(12)}}/></label><label htmlFor="service-wing" className="store-select-label">Business wing<select id="service-wing" value={wing} onChange={e=>choose(e.target.value)}>{categories.map(w=><option key={w}>{w}</option>)}</select></label></div>
 <div className="store-categories" role="group" aria-label="Browse service categories">{categories.map(w=><button key={w} type="button" aria-pressed={wing===w} onClick={()=>choose(w)}>{w==="All"?"All services":w}<span>{w==="All"?pricing.catalog.length:pricing.catalog.filter(s=>s.wing===w).length}</span></button>)}</div>
 <p className="store-count" role="status">{visible.length} services available to explore · {items.length} in your cart</p>
 <div className="drp-catalog store-grid">{visible.slice(0,limit).map(s=><Card render={<article/>} className="drp-service store-card" data-dr-service-id={s.id} key={s.id}><Visual service={s}/><div className="store-card-body"><span className="store-billing">{s.unit==="month"?"Monthly service":s.unit==="project"?"One-time project":"Per "+s.unit}</span><h3>{s.name}</h3><p className="store-description">{descriptions[s.id]}</p><div className="store-price"><span>Starting from</span><strong>{money(s.price)}</strong><small>/ {s.unit}</small></div><button type="button" className="store-add" aria-pressed={items.includes(s.id)} aria-label={(items.includes(s.id)?"Added · Remove ":"Add to cart: ")+s.name} onClick={()=>toggle(s.id)}>{items.includes(s.id)?<>✓ Added · Remove</>:<><Bag/> Add to cart</>}</button></div></Card>)}</div>
 {visible.length>limit&&<div className="drp-more"><button type="button" className="drp-button drp-secondary" onClick={()=>setLimit(v=>v+12)}>Show more services ↓</button><span className="drp-fine">Showing {Math.min(limit,visible.length)} of {visible.length}</span></div>}
 {!visible.length&&<div className="drp-note">No matching services. <button type="button" onClick={()=>{choose("All");setQuery("")}}>Clear filters</button></div>}
 <div className="drp-quote store-summary"><div><Bag/><h3>Your service cart</h3><p>{items.length?items.length+" selected · review your estimate":"Create a custom stack by adding services above."}</p></div><div><p>Monthly starting subtotal: <strong>{money(recurring)}</strong></p><p>One-time / per-unit: <strong>{money(oneTime)}</strong></p><button type="button" className="drp-button" onClick={openCart}>Review cart ({items.length}) ↗</button></div></div>
 <p className="drp-fine">Starting prices, one unit per selected service. Scope and availability confirmed by proposal. Taxes, software, advertising and other external costs extra. Managed-plan tenure savings do not apply to individual services. No payment is collected here.</p>
 {items.length>0&&<div className="store-floating"><div><Bag/><span>{items.length} {items.length===1?"service":"services"} selected</span></div><button type="button" onClick={openCart}>View cart ↗</button></div>}
 <dialog ref={drawer} className="store-drawer" aria-labelledby="cart-title" onClose={()=>{setQuoting(false);cartButton.current?.focus()}}><div className="store-drawer-header"><div><span className="drp-eyebrow">YOUR CUSTOM STACK</span><h2 id="cart-title">Service cart ({items.length})</h2></div><button type="button" aria-label="Close cart" onClick={closeCart}>×</button></div><div className="store-drawer-items">{selected.length?selected.map(s=><article key={s.id}><div><span className="store-billing">{s.wing} · {s.unit}</span><h3>{s.name}</h3><strong>{money(s.price)}</strong></div><button type="button" aria-label={"Remove selected "+s.name} onClick={()=>toggle(s.id)}>Remove</button></article>):<div className="store-empty"><Bag/><h3>Your cart is empty</h3><p>Choose services to build your custom proposal.</p><button className="drp-button drp-secondary" type="button" onClick={closeCart}>Explore services</button></div>}</div><div className="store-drawer-footer"><p>Monthly starting subtotal <strong>{money(recurring)}</strong></p><p>One-time / per-unit starting subtotal <strong>{money(oneTime)}</strong></p><p className="drp-fine">One unit per service. Final scope, timing and costs confirmed in writing.</p>{selected.length>0&&<a className="drp-button" href={href} onClick={event=>{track("dr_quote_intent",{page:"pricing"});if(intakeConfig){event.preventDefault();setQuoting(true)}}}>Request custom quote ↗</a>}{quoting&&selected.length>0&&intakeConfig&&<GuestRequestForm context={{kind:"cart",serviceIds:selected.map(s=>s.id)}} emailHref={href} summary={selected.length+" selected services. Starting estimate only; final scope and price confirmed in writing."}/>}{whatsapp&&<a className="dr-communication-link" href={whatsapp} target="_blank" rel="noopener noreferrer">Discuss selected {selected.length===1?"service":"services"} on WhatsApp ↗</a>}<p className="drp-fine">{intakeConfig?"Submit a quote request for review. No order or payment is taken.":"Opens your email app. No order is placed or payment taken."}</p></div></dialog>
 <noscript><p className="drp-note">Enable JavaScript to build a service cart, or <a href="mailto:digiriseindia@gmail.com?subject=DigiRise%20service%20inquiry">email DigiRise</a> for a proposal.</p></noscript>
 </section>
}
