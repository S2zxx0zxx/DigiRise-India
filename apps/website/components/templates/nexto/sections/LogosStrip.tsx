
import {wings} from "@/lib/public-content";
export default function LogosStrip(){return <section id="about" className="nexto-wrap premium-about" aria-label="About DigiRise">
 <div className="premium-about-intro"><div><span className="nexto-eyebrow">about us</span><p>Digital growth and creative technology for businesses. From the first idea to the final detail.</p><a href="#solutions" className="premium-text-link">Get to know our services <span aria-hidden="true">↗</span></a></div><h2>Connecting ideas.<br/>Creating <em>experiences.</em></h2></div>
 <div className="premium-wing-strip">{wings.map(w=><span key={w.title}><span className="nexto-icon" aria-hidden="true">{w.icon}</span>{w.title}</span>)}</div>
 </section>}
