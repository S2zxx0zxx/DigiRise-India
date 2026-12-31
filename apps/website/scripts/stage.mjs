import {cp,rm,readdir,readFile,writeFile,mkdir} from "node:fs/promises";
import {resolve,relative} from "node:path";
import {createHash} from "node:crypto";
import {validIntakeConfig} from "../../../public/js/dr-intake.mjs";
import {communicationConfig} from "../lib/communication.mjs";
import {reconcileLegacyPricing} from "./legacy-pricing.mjs";
import {stageLegacyMeasurement,releaseFiles} from "./stage-measurement.mjs";
import {reconcilePublicIntegrity} from "./public-integrity.mjs";
import {stageCloudflareArticleCanonical} from "./cloudflare-article-canonical.mjs";
import {helpCenterConfig,tallyFormConfig} from "../lib/support-links.mjs";
import {stageSupport} from "./stage-support.mjs";
import {previewIndexingHeaders} from "./preview-indexing.mjs";
import {assertNoPendingPolicyArtifact} from "./pending-policy-guard.mjs";
import {prepareApprovedNarrowPrivacy,stageApprovedNarrowPrivacy,assertStagedPolicyArtifact} from "./narrow-privacy-release.mjs";
import {currentPrivacyCandidate} from "./current-privacy-release.mjs";
import {currentPrivacyApproval} from "./current-privacy-approval.mjs";
import {privacyPublicLinkVersion} from "../lib/privacy-public-link.mjs";
import {narrowNoticeVersion} from "./narrow-privacy-approval.mjs";
const source=resolve("../../public"),target=resolve("release");
await rm(target,{recursive:true,force:true});await cp(source,target,{recursive:true});
for(const name of await readdir("out"))if(name==="index.html"||name==="index.txt"||name==="_next"||name.startsWith("__next"))await cp(resolve("out",name),resolve(target,name),{recursive:true,force:true});
const intakeConfig=validIntakeConfig(process.env.NEXT_PUBLIC_DR_API_ORIGIN,process.env.NEXT_PUBLIC_DR_TURNSTILE_SITE_KEY);
if((process.env.NEXT_PUBLIC_DR_API_ORIGIN||process.env.NEXT_PUBLIC_DR_TURNSTILE_SITE_KEY)&&!intakeConfig)throw Error("Intake requires an HTTPS origin and Turnstile site key");
const intakeScript=intakeConfig?" https://challenges.cloudflare.com":"";
const intakeConnect=intakeConfig?" "+intakeConfig.origin+intakeScript:"";
const communication=communicationConfig({tawkVerified:process.env.NEXT_PUBLIC_DR_TAWK_VERIFIED,tawkChatUrl:process.env.NEXT_PUBLIC_DR_TAWK_CHAT_URL,whatsappVerified:process.env.NEXT_PUBLIC_DR_WHATSAPP_VERIFIED,whatsappNumber:process.env.NEXT_PUBLIC_DR_WHATSAPP_NUMBER,calendlyVerified:process.env.NEXT_PUBLIC_DR_CALENDLY_VERIFIED,calendlyEventUrl:process.env.NEXT_PUBLIC_DR_CALENDLY_EVENT_URL});
for(const [flag,value] of [["NEXT_PUBLIC_DR_TAWK_VERIFIED",communication.tawk],["NEXT_PUBLIC_DR_WHATSAPP_VERIFIED",communication.whatsapp],["NEXT_PUBLIC_DR_CALENDLY_VERIFIED",communication.calendly]])if(process.env[flag]==="1"&&!value)throw Error("Invalid verified communication configuration: "+flag);
const frameHosts=[...(intakeConfig?["https://challenges.cloudflare.com"]:[]),...(communication.tawk?["https://tawk.to"]:[])];
const publicFrames=frameHosts.length?"; frame-src "+frameHosts.join(" "):"";
const index=resolve(target,"index.html");let home=await readFile(index,"utf8");
if(!home.includes("DigiRise")||!home.includes("nexto-section")||home.includes("css/redesign.css"))throw Error("Nexto cutover missing");
function secureHtml(home){
const hashes=[...new Set([...home.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!/(?:^|\s)src\s*=/.test(m[1])&&m[2].length).map(m=>"'sha256-"+createHash("sha256").update(m[2],"utf8").digest("base64")+"'"))];
const measurement=/^GTM-[A-Z0-9]{4,16}$/.test(process.env.NEXT_PUBLIC_DR_GTM_ID||"");
const scripts=measurement?" https://www.googletagmanager.com https://www.clarity.ms https://*.clarity.ms":"";
const connections=measurement?" https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.clarity.ms https://clarity.ms":"";
const csp=["default-src 'self'","script-src 'self' "+hashes.join(" ")+scripts+intakeScript,"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","font-src 'self' https://fonts.gstatic.com","img-src 'self' data:"+connections,"connect-src 'self'"+connections+intakeConnect,"object-src 'none'","base-uri 'self'","form-action 'self'"].join("; ")+publicFrames;
if(!home.includes("<head>"))throw Error("Cannot insert CSP into static head");
// Keep the character encoding within the first 1024 bytes, before the CSP hash list.
const charset=home.match(/<meta\s+charset=["'][^"']+["']\s*\/?\s*>/i);
if(!charset)throw Error("Missing charset");
home=home.replace(charset[0],"").replace("<head>",'<head>'+charset[0]+'<meta http-equiv="Content-Security-Policy" content="'+csp+'">');
if(home.indexOf(charset[0])>1024)throw Error("Charset must precede CSP");
return home;

}
home=secureHtml(home);await writeFile(index,home);
const pricingDir=resolve(target,"pricing");await mkdir(pricingDir,{recursive:true});
const pricingSource=await readFile(resolve("out","pricing.html"),"utf8").catch(()=>readFile(resolve("out","pricing/index.html"),"utf8"));
const pricingHtml=secureHtml(pricingSource);await writeFile(resolve(pricingDir,"index.html"),pricingHtml);await writeFile(resolve(target,"pricing.html"),pricingHtml);
const sitemapPath=resolve(target,"sitemap.xml");const sitemap=await readFile(sitemapPath,"utf8");await writeFile(sitemapPath,sitemap.replace('</urlset>','<url><loc>https://www.digiriseindia.tech/pricing/</loc></url>\n</urlset>'));
// Static legacy route cannot claim acceptance without the configured gateway.
const leadPath=resolve(target,"leads/index.html");
let lead=await readFile(leadPath,"utf8");
if(lead.includes("Simulated POST response")||!lead.includes("/js/dr-legacy-leads.mjs"))throw Error("Unsafe legacy lead handler");
if(intakeConfig){
 lead=lead.replace(/script-src ([^;]+);/,"script-src $1"+intakeScript+"; frame-src https://challenges.cloudflare.com;").replace(/connect-src ([^;]+);/,"connect-src $1"+intakeConnect+";");
 await writeFile(leadPath,lead);
}
const intakeModule="export const intakeConfig="+JSON.stringify(intakeConfig)+";\n";
await writeFile(resolve(target,"js/dr-intake-config.mjs"),intakeModule);
await reconcileLegacyPricing(target);
await stageCloudflareArticleCanonical(target);
await reconcilePublicIntegrity(target);
const measurementPages=await stageLegacyMeasurement(target);
const helpCenter=helpCenterConfig(process.env.NEXT_PUBLIC_DR_KB_VERIFIED,process.env.NEXT_PUBLIC_DR_KB_URL);
if(process.env.NEXT_PUBLIC_DR_KB_VERIFIED==="1"&&!helpCenter)throw Error("Invalid verified support help center");
const tallyPartner=tallyFormConfig(process.env.NEXT_PUBLIC_DR_TALLY_PARTNER_VERIFIED,process.env.NEXT_PUBLIC_DR_TALLY_PARTNER_APPROVED,process.env.NEXT_PUBLIC_DR_TALLY_PARTNER_URL,"partner");
const tallyFeedback=tallyFormConfig(process.env.NEXT_PUBLIC_DR_TALLY_FEEDBACK_VERIFIED,process.env.NEXT_PUBLIC_DR_TALLY_FEEDBACK_APPROVED,process.env.NEXT_PUBLIC_DR_TALLY_FEEDBACK_URL,"feedback");
for(const [kind,value] of [["PARTNER",tallyPartner],["FEEDBACK",tallyFeedback]])if(process.env[`NEXT_PUBLIC_DR_TALLY_${kind}_VERIFIED`]==="1"&&!value)throw Error("Invalid or unapproved verified Tally form: "+kind);
const supportPages=await stageSupport(target,helpCenter,communication.tawk,communication.calendly,tallyPartner,tallyFeedback);
console.log("Public legacy support staged on",supportPages.length,"eligible HTML files");
const actualPrivacyConfig={origin:intakeConfig?.origin,turnstileSiteKey:intakeConfig?.siteKey,calendlyUrl:communication.calendly,tawk:communication.tawk,whatsapp:communication.whatsapp,helpCenter,tallyPartner,tallyFeedback,measurement:measurementPages.length>0||/^GTM-[A-Z0-9]{4,16}$/.test(process.env.NEXT_PUBLIC_DR_GTM_ID||"")};
const narrowPrivacy=prepareApprovedNarrowPrivacy(actualPrivacyConfig);
if(narrowPrivacy&&currentPrivacyApproval!==null)throw Error("Only one approved privacy profile allowed");
if(narrowPrivacy&&privacyPublicLinkVersion!==narrowNoticeVersion)throw Error("Approved narrow policy lacks matched public link version");
const approvedPrivacy=narrowPrivacy??currentPrivacyCandidate(actualPrivacyConfig);
const legalLeadPath=resolve(target,"leads/index.html");const legalLead=await readFile(legalLeadPath,"utf8");
const legalMarker="<!-- DR-LEGAL-PRIVACY-LINK -->";if(legalLead.split(legalMarker).length!==2)throw Error("Missing or duplicate legacy privacy link insertion point");
await writeFile(legalLeadPath,legalLead.replace(legalMarker,approvedPrivacy?'<p class="privacy-note"><a href="/privacy/" data-privacy-version="DR-LEADS-001">Privacy notice</a></p>':""));
await stageApprovedNarrowPrivacy(target,approvedPrivacy);
const headersPath=resolve(target,"_headers");
const currentHeaders=await readFile(headersPath,"utf8");
const previewHeaders=previewIndexingHeaders(currentHeaders,process.env);
if(previewHeaders!==currentHeaders)await writeFile(headersPath,previewHeaders);
// Preserve the existing PWA route tree; cache the exported hashed resources for offline first return.
const sw=resolve(target,"sw.js");const original=await readFile(sw,"utf8");if(!original.includes("const CACHE_VERSION = 21;"))throw Error("Reconcile PWA cache version");async function paths(dir){const result=[];for(const entry of await readdir(dir,{withFileTypes:true})){const full=resolve(dir,entry.name);if(entry.isDirectory())result.push(...await paths(full));else result.push(full);}return result;}
const nextAssets=(await paths(resolve(target,"_next/static"))).filter(p=>/\.(js|css|woff2?)$/.test(p)).map(p=>p.slice(target.length));
const premiumAssets=(await paths(resolve(target,"assets/premium"))).filter(p=>p.endsWith(".svg")).map(p=>p.slice(target.length));
const portfolioAssets=["proj-3.webp","proj-2.webp","proj-lalsweets.webp","proj-5.webp","proj-4.webp"].map(p=>"/assets/projects/"+p);
for(const path of portfolioAssets)await readFile(resolve(target,"."+path));
const releaseDigest=createHash("sha256");
// Deterministic full staged closure, including the original worker, every legacy HTML/config/asset and exported bundle.
for(const file of await releaseFiles(target)){const path=relative(target,file).split("\\").join("/"),bytes=await readFile(file);if(approvedPrivacy)assertStagedPolicyArtifact(path,bytes,approvedPrivacy);else assertNoPendingPolicyArtifact(path,bytes);releaseDigest.update(path);releaseDigest.update("\0");releaseDigest.update(createHash("sha256").update(bytes).digest());}
const cacheVersion="22-"+releaseDigest.digest("hex").slice(0,12);
console.log("Measurement staged on",measurementPages.length,"eligible HTML files (zero when disabled)");
let worker=original.replace("const SHELL_ASSETS = [","const SHELL_ASSETS = [\n  '/pricing/',\n  '/pricing.html',").replace("const CACHE_VERSION = 21;","const CACHE_VERSION = "+JSON.stringify(cacheVersion)+";").replace("const STATIC_ASSETS = [","const STATIC_ASSETS = ["+[...nextAssets,...premiumAssets,...portfolioAssets].map(a=>JSON.stringify(a)).join(",")+",");

await writeFile(sw,worker);
console.log("Staged static Nexto homepage with preserved legacy route tree in apps/website/release; no deployment.");
