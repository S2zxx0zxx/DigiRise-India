
import {ChromeRibbon} from "./Visuals";
export default function Hero(){
 return <section className="premium-hero nexto-wrap" aria-labelledby="premium-hero-title">
   <div className="premium-hero-shell">
     <div className="premium-hero-copy">
       <span className="premium-kicker">DIGIRISE INDIA · CREATIVE TECHNOLOGY</span>
       <h1 id="premium-hero-title">Ideas into impact.<br/><em>Built for growth.</em></h1>
       <p>Brand, marketing and technology — connected in one creative partner. Build experiences that make your business impossible to ignore.</p>
       <div className="premium-actions"><a href="#contact" className="nexto-pill-dark lg"><span className="nexto-arrow-circ lg" aria-hidden="true">↗</span>Start a project</a><a href="#solutions" className="premium-text-link">Explore services <span aria-hidden="true">↓</span></a></div>
       <span className="premium-hero-note"><span aria-hidden="true">◎</span> India &amp; international project inquiries</span>
     </div>
     <div className="premium-hero-visual"><ChromeRibbon/><div className="premium-glass-note"><span className="premium-kicker">STRATEGY × DESIGN × TECHNOLOGY</span><strong>One vision.<br/>Many possibilities.</strong><span aria-hidden="true">↗</span></div></div>
   </div>
 </section>
}
