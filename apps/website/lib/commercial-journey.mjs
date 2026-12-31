// The public website only records inquiries. It does not authorize payments.
export const commercialJourney=Object.freeze([
 Object.freeze({title:"Request a proposal",description:"Select a plan or services and tell us your requirements. The displayed amount is an estimate."}),
 Object.freeze({title:"Agree the scope in writing",description:"Confirm deliverables, final price, applicable taxes and payment schedule before making a commitment."}),
 Object.freeze({title:"Payment instructions",description:"If the proposal is accepted, confirm invoice or payment instructions with DigiRise. Online checkout availability is not confirmed by this page."}),
 Object.freeze({title:"Verification and delivery",description:"Payment status is confirmed separately from a proposal request. Delivery and review follow the agreed scope and milestones."})
]);
export const acceptedCommercialCopy="Your request is recorded, not a confirmed order or payment. Keep the reference when asking about your proposal or payment instructions.";
export function commercialFollowupHref(reference){
 // Match the existing intake response contract. Never add customer fields or payment amounts.
 if(typeof reference!=="string"||reference.trim()!==reference||!/^DR-[a-zA-Z0-9_-]{6,100}$/.test(reference))return null;
 const subject="DigiRise proposal follow-up";
 const body="Request reference: "+reference+"\nPlease confirm my proposal status and the next steps. I will confirm payment instructions separately before paying.";
 return "mailto:digiriseindia@gmail.com?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
}
