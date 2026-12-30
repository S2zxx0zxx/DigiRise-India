
import {services,wings,inquiryHref} from "@/lib/public-content";
import {pricing,money} from "@/lib/pricing";
function ServiceList({index}:{index:number}){
 const w=wings[index];
 return <div id={"wing-"+w.title.toLowerCase()} className="premium-service-list">
 <div className="premium-service-heading"><span className="nexto-icon" aria-hidden="true">{w.icon}</span><h3>{w.title}</h3><span className="premium-service-count">{w.ids.length?String(w.ids.length).padStart(2,"0")+(w.ids.length===1?" service":" services"):"Explore"}</span></div>
 {w.ids.length>0?<ul>{services.filter(s=>(w.ids as readonly string[]).includes(s.id)).map(s=><li key={s.id}><a href={inquiryHref({serviceId:s.id,subject:"Project inquiry"})}>{s.name}<span aria-hidden="true">↗</span></a></li>)}</ul>:<div className="premium-service-description"><p>{w.body}</p><a className="nexto-pill-light" href={w.href}>{w.meta} ↗</a></div>}
 </div>
}
export default function Discovery(){return <section id="services" className="nexto-section premium-discovery"><div className="nexto-wrap">
 <div className="nexto-section-head"><div><span className="nexto-eyebrow">service discovery · 02</span><h2 className="mt-4">Find the <em>right fit.</em></h2></div><p className="nexto-section-lede">Explore our service catalog. Scope, availability and pricing are confirmed directly.</p></div>
 <div className="premium-discovery-grid">
 <div className="premium-service-column"><ServiceList index={0}/></div>
 <div className="premium-service-column"><ServiceList index={1}/><ServiceList index={4}/><ServiceList index={5}/></div>
 <div className="premium-service-column"><ServiceList index={2}/><ServiceList index={3}/><div id="packages" className="premium-service-quote"><span className="premium-kicker">TAILORED TO YOUR PROJECT</span><h3>Find your growth plan</h3><p>Four managed plans from {money(pricing.plans[0].price)} / month. Focused Essentials option and individual services available.</p><a className="nexto-pill-dark" href="/pricing/"><span aria-hidden="true" className="nexto-arrow-circ">↗</span>Explore pricing</a></div></div>
 </div></div></section>}
