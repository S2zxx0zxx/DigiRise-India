// Public-site measurement only. No form fields, raw URLs, searches or personal identifiers.
export const CONSENT_KEY = "digirise-analytics-consent-v1";
const plainEvents = new Set(["dr_page_view","dr_contact_click","dr_email_click","dr_whatsapp_click","dr_phone_click","dr_form_start","dr_email_draft_prepared","dr_quote_intent","dr_plan_selected","dr_tenure_selected","dr_service_filter","dr_scroll"]);
const cartEvents = new Set(["add_to_cart","remove_from_cart","view_cart"]);
const validId = value => typeof value === "string" && /^(?:s[1-6]-[1-9][0-9]?|foundation|growth|scale|max|essentials)$/.test(value);
export function validContainer(id){return typeof id === "string" && /^GTM-[A-Z0-9]{4,16}$/.test(id)}
export function buildEvent(event, details = {}) {
  if (!plainEvents.has(event) && !cartEvents.has(event)) return null;
  const result = {event};
  if (["home","pricing"].includes(details.page)) result.dr_page = details.page;
  if (validId(details.id)) result.dr_item_id = details.id;
  if ([1,3,6,12].includes(details.months)) result.dr_months = details.months;
  if ([25,50,75,100].includes(details.depth)) result.dr_scroll_depth = details.depth;
  if (cartEvents.has(event)) {
    const items = (Array.isArray(details.items)?details.items:[]).filter(x=>x && validId(x.id) && Number.isSafeInteger(x.price) && x.price>=0 && ["month","project","design","video","SKU","asset","product scope","campaign"].includes(x.unit)).slice(0,60).map(x=>({item_id:x.id,price:x.price,quantity:1,item_variant:x.unit}));
    // Mixed recurring/per-unit cart values must not be reported as realized revenue.
    if (!items.length) return null;
    result.ecommerce = {currency:"INR",items};
    if (event!=="view_cart") result.ecommerce.value = items.reduce((n,x)=>n+x.price,0);
  }
  return result;
}
let active = false;
export function setMeasurementActive(value){active = value===true}
export function track(event,details){
  if (!active || typeof window==="undefined" || !Array.isArray(window.dataLayer)) return;
  const payload=buildEvent(event,details);
  if (!payload) return;
  if(payload.ecommerce) window.dataLayer.push({ecommerce:null});
  window.dataLayer.push(payload);
}
