// Editorial public support knowledge, generated from the approved pricing registry.
// No customer data, credentials, provider actions or claims outside the public scope.
const PUBLIC_PRICING="https://www.digiriseindia.tech/pricing/";
const WING_DESCRIPTIONS=Object.freeze({
 Digital:"Reach the right audience through advertising, search, social media and lead-generation management.",
 Technology:"Build and maintain the websites, stores, applications and digital experiences your business needs.",
 Automation:"Connect workflows through AI assistants, CRM, WhatsApp and automation implementations.",
 Intelligence:"Make informed decisions with audits, research, analytics and reporting.",
 Media:"Create distinctive design, video, branding, packaging, motion and 3D assets.",
 Partners:"Coordinate influencer campaigns, marketplaces, creators and strategic partners."
});
const UNIT_TITLES=Object.freeze({"month":"Monthly services","project":"One-time projects","design":"Per design","video":"Per video","SKU":"Per SKU","asset":"Per asset","product scope":"Per product scope","campaign":"Per campaign"});
function safeText(value){if(typeof value!=="string"||!value.trim())throw new TypeError("Invalid public catalog text");return value;}
function money(n){if(!Number.isSafeInteger(n)||n<0)throw new TypeError("Invalid public catalog price");return "₹"+n.toLocaleString("en-IN");}
const paragraph=text=>({type:"paragraph",text:safeText(text)});
const heading=text=>({type:"heading",text:safeText(text)});
const list=items=>({type:"list",items:items.map(safeText)});
const steps=items=>({type:"steps",items:items.map(safeText)});
const note=text=>({type:"note",text:safeText(text)});
function article(slug,title,category,summary,blocks){
 const ordered=[paragraph(summary),...blocks,heading("Take the next step"),paragraph("Official service and pricing reference: "+PUBLIC_PRICING)];
 const body=ordered.map(b=>b.type==="list"?b.items.map(x=>"• "+x).join("\n"):b.type==="steps"?b.items.map((x,i)=>(i+1)+". "+x).join("\n"):b.text).join("\n\n");
 return Object.freeze({slug,title,category,summary,blocks:ordered,body});
}
export function createSupportKnowledge(registry){
 if(!registry||registry.currency!=="INR"||typeof registry.version!=="string"||!Array.isArray(registry.wings)||!Array.isArray(registry.plans)||!Array.isArray(registry.catalog)||!Array.isArray(registry.faqs)||!Array.isArray(registry.tenureDiscounts)||!registry.essentials)throw new TypeError("Expected approved public pricing catalog");
 if(registry.wings.some(w=>!Object.hasOwn(WING_DESCRIPTIONS,w)))throw new TypeError("Unreviewed support wing");
 const entries=registry.catalog;
 if(new Set(entries.map(e=>e.id)).size!==entries.length||entries.some(e=>!registry.wings.includes(e.wing)||!Object.hasOwn(UNIT_TITLES,e.unit)))throw new TypeError("Invalid catalog identifiers/wings or units");
 const allPlans=[registry.essentials,...registry.plans];
 const sourceNote="These are standard public rates from "+registry.version+". Confirm current pricing, availability and written scope before agreeing to work. Applicable tax and external costs are separate.";
 const Articles=[
  article("about-digirise","About DigiRise India","Getting started","One starting point. Six specialist service areas. Find the right support for your business, from a focused service to an ongoing managed engagement.",[
   heading("Choose your area of growth"),list(registry.wings.map(w=>w+" — "+WING_DESCRIPTIONS[w])),
   heading("How to work with us"),steps(["Tell us your objective and what is already in place.","Choose a managed plan or build an individual service stack.","Review the written scope, available capacity, deliverables and acceptance criteria before work starts."]),
   note("You do not need to choose everything at once. We agree the scope and budget with you; no obligation is created by browsing the catalog.")]),
  article("managed-plans","Managed plan pricing and what is included","Pricing and billing","Start with the scope your business actually needs. Compare all five managed offers below, from a focused social presence to a strategic growth partnership.",[
   heading("Quick price comparison"),list(allPlans.map(p=>p.name+" — "+money(p.price)+"/month")),
   ...allPlans.flatMap(p=>[heading(p.name+" | "+money(p.price)+"/month"),paragraph(p.desc),list(p.features)]),
   heading("Before you choose"),note("These monthly fees cover agreed managed-service capacity, not the advertising budget or third-party costs. New builds and additional implementation are separately scoped."),paragraph(sourceNote)]),
  article("tenure","Engagement length and discounts","Pricing and billing","A longer fixed engagement can reduce the standard contract value. The important distinction: the saving applies to the full agreed term, not an extra monthly offer.",[
   heading("Compare fixed commitments"),list(registry.tenureDiscounts.map(t=>t.months+" month"+(t.months===1?"":"s")+": "+t.percent+"% discount on the standard full-term plan total.")),
   heading("How the total works"),paragraph("Full-term price = standard monthly plan price × fixed commitment months × (1 − applicable discount). Monthly advance installments and rounding reconciliation are then agreed in writing."),
   heading("What is eligible"),list(["Managed plans, including Foundation Essentials.","Not individual service purchases, applicable tax or external expenses.","Early exit and renewal are confirmed in your written proposal."]),
   note("A discounted total is the price for the full fixed commitment, not the price for a single month."),paragraph(sourceNote)]),
  article("quote","How to request a proposal","Getting started","A good proposal starts with a clear objective, not a guess at the final price. Here is the quickest way to help us understand your needs.",[
   heading("Four simple steps"),steps(["Open the official pricing page and choose a managed plan or relevant individual services.","Prepare an inquiry with your business sector, public website or social links, objectives, desired deliverables, budget range and timeline.","Our team reviews the request and confirms availability, scope, deliverables, acceptance criteria and a written quote.","Agree the scope and payment schedule before work starts."]),
   heading("What happens after you prepare the inquiry"),paragraph("Preparing a quote inquiry does not automatically send it, place an order or charge your account. Use the available official contact option; if a form is unavailable, prepare an email inquiry."),
   note("Never send a password, OTP or payment card in chat.")]),
  article("onboarding","What information helps us start work?","Getting started","A little preparation helps the project start with fewer surprises. You can share useful business context without exposing sensitive account details.",[
   heading("Your onboarding checklist"),list(["Business goal and target audience or market.","Public website or public social channels.","Brand preferences and approved materials you are entitled to share.","Priority deliverables, budget range and intended timing."]),
   heading("After the proposal"),paragraph("The team confirms responsibilities, required assets, access method, review process and milestones after written scope approval."),
   heading("Access safely"),list(["Use least-privilege collaborator access where supported.","Do not grant more access than the agreed work requires.","Never share passwords, recovery codes, private keys or customer files in chat."])]),
  article("payments","Billing, external costs and scope changes","Pricing and billing","Know what you are paying for before making a commitment. Managed services, one-time projects and external expenses have distinct rules.",[
   heading("Managed plans"),paragraph("Managed plans are billed monthly in advance under the agreed engagement."),
   heading("One-time projects"),paragraph("The proposed one-time project schedule is 50% advance, 30% milestone and 20% handover, subject to written agreement."),
   heading("Costs outside the agency fee"),list(["Advertising spend and applicable taxes.","Domains, hosting, software licenses and AI API usage.","WhatsApp messaging, vendors and additional production expenses."]),note("External spending must be approved before it is incurred."),
   heading("Scope or payment questions"),paragraph("Equivalent delivery capacity may be reallocated by mutual agreement. Additional scope needs a written change order; unused capacity does not automatically roll over. Never pay through a link or account not confirmed in your written quote.")]),
  article("support","How to get technical support and escalate a concern","Support and privacy","Describe the issue in a way that helps us reproduce it. Keep sensitive information out of support messages and ask for human review when the situation needs it.",[
   heading("Send a helpful issue report"),steps(["Name the affected page or feature.","Describe the steps to reproduce the issue.","Explain expected versus observed behavior.","Tell us your browser/device and approximate time."]),
   note("If you share a screenshot, redact personal and financial information first."),
   heading("When a human should review it"),list(["Billing disputes, payment discrepancies or account security.","Unusual requests, private records or uncertain project scope.","Before making another payment when the previous payment status is unclear."]),
   heading("Support expectations"),paragraph("An initial response target is not a resolution guarantee. Max has an initial response target of 2 business hours within agreed support conditions; other targets and revision rounds are scoped per plan during business hours. We do not promise 24/7 staffing or guaranteed outcomes."),
   note("Never share OTPs, passwords, payment cards, API tokens, bank statements or customer contact lists through support chat.")]),
  article("service-boundaries","What retainers cover and what they do not","Support and privacy","A managed engagement works best when both sides understand the delivery capacity and the outcomes it cannot promise.",[
   heading("Included in agreed scope"),paragraph("Retainers cover bounded maintenance and improvements of compatible existing systems included in the plan."),
   heading("Quoted separately"),list(["New websites and stores.","New brand identities.","Custom automation implementations."]),
   heading("How we measure quality"),paragraph("We commit to agreed deliverables and quality checks, not guaranteed sales, search rankings, lead volumes, ROAS or other business outcomes. Scope, acceptance and revision terms must be written before delivery.")]),
  ...registry.wings.map(w=>{
   const rows=entries.filter(e=>e.wing===w);const units=[...new Set(rows.map(e=>e.unit))];
   return article("catalog-"+w.toLowerCase(),w+" services and public rates","Service catalog",WING_DESCRIPTIONS[w]+" Explore the exact public rates below, grouped by billing unit.",[
    ...units.flatMap(unit=>[heading(UNIT_TITLES[unit]),list(rows.filter(e=>e.unit===unit).map(e=>safeText(e.name)+" — "+money(e.price)+" / "+safeText(e.unit)))]),
    heading("Need a combination of services?"),paragraph("Choose the services that fit your objective. We confirm scope, timing, delivery capacity and a written quote before work starts; browsing or choosing services does not automatically charge you."),
    note(sourceNote)]);
  }),
  article("faq","Frequently asked questions","Support and privacy","Quick answers to common questions about scope, pricing, contracts and support. If your situation needs a tailored answer, request a written proposal or human review.",registry.faqs.flatMap(row=>{if(!Array.isArray(row)||row.length!==2)throw new TypeError("Invalid public FAQ");return [heading(safeText(row[0])),paragraph(safeText(row[1]))];}))
 ];
 if(new Set(Articles.map(a=>a.slug)).size!==Articles.length)throw new Error("Duplicate knowledge article");
 return Object.freeze({schemaVersion:2,sourceVersion:registry.version,currency:registry.currency,source:PUBLIC_PRICING,publication:"draft-review-required",articles:Articles});
}
