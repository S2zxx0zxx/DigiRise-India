
import {cases} from "@/lib/public-content";
import {CaseArt} from "./Visuals";
export default function Showcase(){return <section className="nexto-section" id="showcase"><div className="nexto-wrap">
 <div className="nexto-section-head"><div><span className="nexto-eyebrow">showcase · 03</span><h2 className="mt-4">Explore our <em>published work.</em></h2></div><a href="#case-library" className="nexto-pill-light">All case studies ↗</a></div>
 <div id="case-library" className="premium-case-grid">{cases.map((w,i)=><a className="premium-case" href={w.href} key={w.href}><div className="premium-case-media"><CaseArt kind={i}/><span className="premium-case-art-label">Illustrative cover</span></div><div className="premium-case-caption"><div><span className="premium-kicker">{w.tags.join(" · ")}</span><h3>{w.title}</h3><p>Explore the published case study.</p></div><span className="premium-circle-arrow" aria-hidden="true">↗</span></div></a>)}</div>
 </div></section>}
