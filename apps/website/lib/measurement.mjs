// Public-site measurement only. Allowlisted route/content IDs; never pass raw URLs, contact fields or search strings.
export const CONSENT_KEY = "digirise-analytics-consent-v2";
export const LEGACY_CONSENT_KEY = "digirise-analytics-consent-v1";
export const DENIAL_KEY = "digirise-analytics-denial-v2";
export const CONSENT_CHANNEL = "digirise-analytics-preferences-v2";
const canonicalOrigin = "https://www.digiriseindia.tech";
const routeGroups = {
  home:["/"], pricing:["/pricing/"],
  blog:["/blog/","/blog/canva-se-professional-posts-2026.html","/blog/digirise-india-8-software-1-agency-2026.html","/blog/digital-marketing-agency-vs-khud-2026.html","/blog/google-my-business-setup-2025.html","/blog/meta-ads-kaise-chalayein-2026.html","/blog/website-cost-india-2025.html","/blog/whatsapp-business-customers-2026.html","/blog/whatsapp-se-online-business-kaise-shuru-karein-2026.html","/blog/category/agency-capabilities/","/blog/category/local-seo/","/blog/category/meta-ads/"],
  portfolio:["/case-studies/farm-fresh/","/case-studies/kirtilals/","/case-studies/lal-sweets/","/case-studies/tradescribe/"],
  comparison:["/compare/agency-vs-inhouse-team/","/compare/digirise-vs-freelancer/"],
  glossary:["/glossary/"], partner:["/growth-partner-program/"],
  industries:["/industries/fashion/","/industries/jewelry/","/industries/sweets-and-food/"],
  locations:["/locations/delhi/","/locations/dubai/","/locations/kolkata/","/locations/london/","/locations/mumbai/"],
  lead:["/leads/"], tools:["/tools/","/tools/ad-budget-calculator/","/tools/ad-copy-generator/","/tools/roi-calculator/","/tools/website-speed-checker/"]
};
const routes = new Map(Object.entries(routeGroups).flatMap(([page,paths])=>paths.map(path=>[path,page])));
const allowReplay = new Set(["blog","portfolio","comparison","glossary","industries","locations","partner"]);
const plainEvents = new Set(["dr_page_view","dr_contact_click","dr_email_click","dr_whatsapp_click","dr_phone_click","dr_form_start","dr_email_draft_prepared","dr_quote_intent","dr_plan_selected","dr_tenure_selected","dr_service_filter","dr_scroll","dr_service_viewed","dr_service_details_opened","dr_portfolio_viewed","dr_faq_opened","dr_pricing_viewed","dr_plan_compared","dr_pricing_calculated","dr_resource_download","dr_chat_intent","dr_consultation_intent"]);
const cartEvents = new Set(["add_to_cart","remove_from_cart","view_cart","dr_cart_updated"]);
const validId = value => typeof value === "string" && /^(?:s[1-6]-[1-9][0-9]?|foundation|growth|scale|max|essentials)$/.test(value);
const validCategory = value => ["all","digital","technology","automation","intelligence","media","partners"].includes(value);
export function validContainer(id){return typeof id === "string" && /^GTM-[A-Z0-9]{4,16}$/.test(id)}
export function validChoice(value){return value==="analytics"||value==="analytics_replay"||value==="denied"}
export function classifyPath(path){
  if(typeof path!=="string"||!path.startsWith("/")||path.includes("\\")||path.includes("%")||path.includes("?")||path.includes("#")||path.includes("//"))return null;
  if(path==="/pricing.html")path="/pricing/";
  if(path.endsWith("/index.html"))path=path.slice(0,-"index.html".length);
  if(!path.endsWith("/")&&!path.endsWith(".html"))path+="/";
  const page=routes.get(path);
  return page?{page,path,location:canonicalOrigin+path,replayAllowed:allowReplay.has(page)}:null;
}
// Exact, explicitly approved taxonomy; no arbitrary campaign strings. New campaign labels require review.
const campaignValues = {
  utm_source:new Set(["google","instagram","facebook","linkedin","youtube","metricool","newsletter","direct","whatsapp"]),
  utm_medium:new Set(["organic","social","email","referral","cpc","direct"]),
  utm_campaign:new Set(["organic","agency-launch","service-discovery","consultation","pricing","brand"])
};
const publicAnchors = new Set(["home","hero","contact","faq","about","solutions","services","packages","showcase","case-library","process","markets","pricing-main","investment","compare","fit","services-catalog","industries","projects","ai-tools","roi-calc","audit"]);
export function measurementContext(location){
  const route=classifyPath(location?.pathname);
  if(!route)return null;
  const campaign={};
  const params=new URLSearchParams(location.search||"");
  for(const [key,value] of params){
    if(!Object.hasOwn(campaignValues,key)||!campaignValues[key].has(value)||Object.hasOwn(campaign,key))return null;
    campaign[key]=value;
  }
  // Unknown fragments might contain access tokens; never initialize the vendor on such a URL.
  if(location.hash&&!publicAnchors.has(location.hash.slice(1)))return null;
  return {...route,campaign};
}
export function buildEvent(event, details = {}) {
  if (!plainEvents.has(event) && !cartEvents.has(event)) return null;
  const result = {event};
  if (Object.hasOwn(routeGroups,details.page)) result.dr_page = details.page;
  if (validId(details.id)) result.dr_item_id = details.id;
  if (validCategory(details.category)) result.dr_category = details.category;
  if ([1,3,6,12].includes(details.months)) result.dr_months = details.months;
  if ([25,50,75,100].includes(details.depth)) result.dr_scroll_depth = details.depth;
  if (cartEvents.has(event)) {
    const items = (Array.isArray(details.items)?details.items:[]).filter(x=>x && validId(x.id) && Number.isSafeInteger(x.price) && x.price>=0 && x.price<=1_000_000 && ["month","project","design","video","SKU","asset","product scope","campaign"].includes(x.unit)).slice(0,60).map(x=>({item_id:x.id,price:x.price,quantity:1,item_variant:x.unit}));
    // Mixed recurring/per-unit cart values must not be reported as realized revenue.
    if (!items.length) return event==="view_cart"||event==="dr_cart_updated"?result:null;
    result.ecommerce = {currency:"INR",items};
    if (event==="add_to_cart"||event==="remove_from_cart") result.ecommerce.value = items.reduce((n,x)=>n+x.price,0);
  }
  return result;
}
let active = false;
let context = null;
const once = new Set();
export function setMeasurementActive(value, nextContext=null){
  active = value===true;
  const nextPath=nextContext?.path;
  if(context?.path!==nextPath)once.clear();
  context=active?nextContext:null;
  if(!active)once.clear();
}
export function track(event,details={}){
  if (!active || typeof window==="undefined" || !Array.isArray(window.dataLayer)) return;
  // Even if a foreign script changes the fragment, do not emit first-party events on an unsafe URL.
  if(context && measurementContext(window.location)?.path!==context.path)return;
  const payload=buildEvent(event,{...details,...(context?{page:context.page}:{})});
  if (!payload) return;
  if(context){
    payload.dr_page_location=context.location;
    for(const [key,value] of Object.entries(context.campaign||{}))payload["dr_"+key]=value;
  }
  if(["dr_page_view","dr_form_start","dr_pricing_viewed","dr_service_viewed"].includes(event)){
    const key=event+":"+String(payload.dr_item_id||"");
    if(once.has(key))return;
    once.add(key);
  }
  // GTM dataLayer v2 persists values between events. Clear every reviewed
  // optional field explicitly so an unrelated event cannot inherit a prior
  // item/category/campaign or cart payload. Keep the strict buildEvent API.
  for(const key of ["dr_page","dr_page_location","dr_item_id","dr_category","dr_months","dr_scroll_depth","dr_utm_source","dr_utm_medium","dr_utm_campaign"]){
    if(!Object.hasOwn(payload,key))payload[key]=null;
  }
  if(payload.ecommerce)window.dataLayer.push({ecommerce:null});
  else payload.ecommerce=null;
  window.dataLayer.push(payload);
}
