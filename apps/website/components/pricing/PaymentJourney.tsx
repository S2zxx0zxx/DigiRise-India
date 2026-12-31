import {commercialJourney} from "@/lib/commercial-journey.mjs";
export default function PaymentJourney(){
 return <section className="drp-section" id="payment-journey" aria-labelledby="payment-journey-title">
  <div className="drp-heading"><span className="drp-eyebrow">FROM PROPOSAL TO DELIVERY</span><h2 id="payment-journey-title">Know exactly what happens next.</h2><p>Choosing a service is a request for review, not a payment.</p></div>
  <ol className="drp-payment-journey">{commercialJourney.map((step,index)=><li key={step.title}><span className="drp-eyebrow" aria-hidden="true">{String(index+1).padStart(2,"0")}</span><h3>{step.title}</h3><p>{step.description}</p></li>)}</ol>
  <div className="drp-note"><strong>Payment safety:</strong> No payment is collected on this page. Do not share card details, passwords, OTPs or UPI PINs in an enquiry. For a missing or uncertain payment, contact DigiRise before paying again. <a href="/#contact">Contact DigiRise</a>.</div>
 </section>;
}
