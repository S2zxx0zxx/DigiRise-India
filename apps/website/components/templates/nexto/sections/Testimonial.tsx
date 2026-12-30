
import {DottedWorld} from "./Visuals";
const markets=[["Kolkata","/locations/kolkata/"],["Mumbai","/locations/mumbai/"],["Delhi","/locations/delhi/"],["Dubai","/locations/dubai/"],["London","/locations/london/"]];
export default function Testimonial(){return <section className="nexto-section" id="markets"><div className="nexto-wrap"><div className="premium-market">
 <div className="premium-market-top"><span className="premium-kicker">market focus · 05</span><h2>Built in India.<br/>Open to the <em>world.</em></h2><p>We welcome local and international project inquiries. Explore market information and discuss your audience before agreeing on delivery.</p></div>
 <DottedWorld/><div className="premium-market-links" aria-label="Explore market information">{markets.map(([n,url])=><a key={url} href={url}>{n} <span aria-hidden="true">↗</span></a>)}</div><p className="premium-market-disclaimer">Market exploration · markers do not represent office locations or confirmed client presence.</p>
 </div></div></section>}
