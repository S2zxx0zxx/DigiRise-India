// Only owner-verified public contact values are enabled. No tokens, PII or API secrets.
// These validators check shape, not ownership. Actual provider ownership and account scope
// are separate release gates; set verified flags only after that operational check.
function exactUrl(raw){
  if(typeof raw!=="string"||!raw||raw.trim()!==raw||/[\\\s%]/.test(raw))return null;
  try{const url=new URL(raw);if(url.protocol!=="https:"||url.username||url.password||url.port||url.hash||url.href!==raw)return null;return url}catch{return null}
}
export function validTawkChat(raw){
  const url=exactUrl(raw);
  if(!url||url.origin!=="https://tawk.to"||!/^\/chat\/[a-f0-9]{24}\/[a-zA-Z0-9_-]{1,80}$/.test(url.pathname)||
    !["","?layout=modern","?layout=legacy"].includes(url.search))return null;
  return url.href;
}
export function validWhatsApp(number){
  // E.164 digits only (no spaces, plus signs, dial prefixes, query values or leading zero).
  if(typeof number!=="string"||!(/^[1-9]\d{7,14}$/.test(number)))return null;
  return "https://wa.me/"+number;
}
export function validCalendly(raw){
  const url=exactUrl(raw);
  // Permit only the reusable, specific public personal owner/event URL. Exclude invitee
  // detail, one-time/private token, sign-in/account, and arbitrary query payload routes.
  if(!url||url.origin!=="https://calendly.com"||url.search||!/^\/[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}\/[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}\/?$/.test(url.pathname))return null;
  const first=url.pathname.split("/")[1].toLowerCase();
  if(["app","account","login","signup","api","d","events","invitees","cancel","reschedule","oauth","help"].includes(first))return null;
  return url.href;
}
export function communicationConfig(values={}){
  const confirmed=(flag,value,validator)=>flag==="1"?validator(value):null;
  return Object.freeze({
    tawk:confirmed(values.tawkVerified,values.tawkChatUrl,validTawkChat),
    whatsapp:confirmed(values.whatsappVerified,values.whatsappNumber,validWhatsApp),
    calendly:confirmed(values.calendlyVerified,values.calendlyEventUrl,validCalendly)
  });
}
// Optional prefill is derived from a fixed public intent, never user-entered form/chat text.
export function whatsappForIntent(base,intent){
  if(typeof base!=="string"||!/^https:\/\/wa\.me\/[1-9]\d{7,14}$/.test(base))return null;
  const labels={project:"a project",pricing:"your service pricing",foundation:"the Foundation plan",growth:"the Growth plan",scale:"the Scale plan",max:"the Max plan",essentials:"the Essentials plan",stack:"a custom service stack"};
  const label=Object.hasOwn(labels,intent)?labels[intent]:typeof intent==="string"&&/^s[1-6]-[1-9][0-9]?$/.test(intent)?"catalog service "+intent:null;
  if(!label)return null;
  return base+"?text="+encodeURIComponent("Hello DigiRise, I would like to discuss "+label+".");
}
const consultationHref="mailto:digiriseindia@gmail.com?subject="+encodeURIComponent("DigiRise consultation inquiry");
export {consultationHref};
