
import {services,wings,inquiryHref} from "@/lib/public-content";
export default function Discovery(){return <section id="services" className="nexto-section premium-discovery"><div className="nexto-wrap">
 <div className="nexto-section-head"><div><span className="nexto-eyebrow">service discovery · 02</span><h2 className="mt-4">Find the <em>right fit.</em></h2></div><p className="nexto-section-lede">Explore our service catalog. Scope, availability and pricing are confirmed directly.</p></div>
 <div className="premium-discovery-grid">{wings.map((w,i)=><div id={"wing-"+w.title.toLowerCase()} className={"premium-service-list premium-service-list-"+i} key={w.title}>
 <div className="premium-service-heading"><span className="nexto-icon" aria-hidden="true">{w.icon}</span><h3>{w.title}</h3><span className="premium-service-count">{w.ids.length?String(w.ids.length).padStart(2,"0")+" services":"Explore"}</span></div>
 {w.ids.length>0?<ul>{services.filter(s=>(w.ids as readonly string[]).includes(s.id)).map(s=><li key={s.id}><a href={inquiryHref({serviceId:s.id,subject:"Project inquiry"})}>{s.name}<span aria-hidden="true">↗</span></a></li>)}</ul>:<div className="premium-service-description"><p>{w.body}</p><a className="nexto-pill-light" href={w.href}>{w.meta} ↗</a></div>}
 </div>)}</div></div></section>}
