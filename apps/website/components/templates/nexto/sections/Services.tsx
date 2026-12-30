
import {wings} from "@/lib/public-content";
import {WingArt} from "./Visuals";
export default function Services(){return <section className="nexto-section" id="solutions"><div className="nexto-wrap">
 <div className="nexto-section-head"><div><span className="nexto-eyebrow">solutions · 01</span><h2 className="mt-4">Six ways to <em>move forward.</em></h2></div><p className="nexto-section-lede">Strategy, design, technology and growth. Explore the business wing that fits your next project.</p></div>
 <div className="premium-bento">{wings.map((w,i)=><a key={w.title} href={w.href} className={"premium-wing premium-wing-"+i}>
   <span className="premium-wing-index">0{i+1} / 06</span><WingArt kind={i}/>
   <div className="premium-wing-copy"><h3>{w.title}</h3><p>{w.body}</p></div>
   <span className="premium-wing-cta">{w.meta}<span aria-hidden="true">↗</span></span>
 </a>)}</div></div></section>}
