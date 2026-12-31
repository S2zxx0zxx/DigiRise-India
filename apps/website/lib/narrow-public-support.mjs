// Owner-approved narrow Privacy + existing Tawk support release, no GRIS integration flags.
// Exact public canonical host only. No environment override can enable a preview or other host.
export const PUBLIC_HOST="www.digiriseindia.tech";
export const WIDGET_URL="https://tawk.to/chat/6b35861fbd2efd431f4cac7a/1kb4h7rle?layout=modern";
export const HELP_URL="https://digiriseindia.tawk.help/";
export const BOOKING_URL="https://calendly.com/theliquidlounge-co/30min";
export const SUPPORT_EMAIL="digiriseindia@gmail.com";
export const PRIVACY_PATH="/privacy/";
export const PRIVACY_VERSION="DR-PRIVACY-005";
export const TALLY_PARTNER_URL="https://tally.so/r/8NGR05";
export const TALLY_FEEDBACK_URL="https://tally.so/r/Dq5ZlR";
// Only distinct, opt-in public feedback/partner contexts; no inquiry duplication or prefill.
export function tallyLinksForPath(path){
 if(path==="/"||path==="/pricing"||path==="/pricing/")return Object.freeze({kind:"feedback",url:TALLY_FEEDBACK_URL});
 if(path==="/growth-partner-program"||path==="/growth-partner-program/")return Object.freeze({kind:"partner",url:TALLY_PARTNER_URL});
 return null;
}
export function isCanonicalSupportHost(location){
 return Boolean(location&&location.protocol==="https:"&&location.hostname===PUBLIC_HOST&&(!location.port||location.port==="443"));
}
export function isNextoSupportPath(path){return path==="/"||path==="/pricing"||path==="/pricing/"}
export function isLegacySupportPath(path){
 if(typeof path!=="string"||path.includes("..")||path.includes("\\")||/[?#]/.test(path))return false;
 return /^(?:\/leads\/?|\/growth-partner-program\/?|\/(?:blog|tools|industries|services|case-studies|projects|locations)(?:\/[a-z0-9][a-z0-9-]*(?:\.html)?)*\/?)$/i.test(path);
}
