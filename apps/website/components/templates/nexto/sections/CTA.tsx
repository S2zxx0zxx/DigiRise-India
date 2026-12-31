import {ChromeRibbon} from "./Visuals";
import InquiryForm from "./InquiryForm";
import CommunicationOptions from "@/components/contact/CommunicationOptions";
export default function CTA(){
 return <section className="nexto-section premium-contact-section" id="contact"><div className="nexto-wrap"><div className="premium-contact"><div className="premium-contact-art"><ChromeRibbon id="contact"/></div><div className="premium-contact-copy"><span className="premium-kicker">LET'S BUILD · 07</span><h2>Let's create<br/>something <em>great.</em></h2><p>Tell us what you want to build. We can discuss your requirements, scope, availability and a suitable quote.</p><a href="mailto:digiriseindia@gmail.com?subject=DigiRise%20project%20inquiry" className="nexto-pill-light">Start a project by email ↗</a><a href="mailto:digiriseindia@gmail.com" className="premium-contact-email">digiriseindia@gmail.com</a><a href="/leads/" className="premium-contact-email">Prepare an audit inquiry ↗</a><CommunicationOptions page="home"/></div>
 <InquiryForm/>
 </div></div></section>
}
