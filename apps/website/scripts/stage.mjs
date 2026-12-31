import {cp,rm,readdir,readFile,writeFile,mkdir} from "node:fs/promises";
import {resolve,relative,sep} from "node:path";
import {createHash} from "node:crypto";
import {reconcileLegacyPricing} from "./legacy-pricing.mjs";
import {stageLegacyAuditPromotions} from "./legacy-audit-promotions.mjs";
import {renderNarrowPrivacy,previewNoindexHeaders} from "./narrow-support-privacy.mjs";
import {renderPublicLegalPack} from "./public-legal-render.mjs";
import {PUBLIC_LEGAL_LINKS,renderLegalFooterLinks} from "../lib/public-legal-links.mjs";
import {isLegacySupportPath} from "../lib/narrow-public-support.mjs";
const source=resolve("../../public"),target=resolve("release");
await rm(target,{recursive:true,force:true});await cp(source,target,{recursive:true});
for(const name of await readdir("out"))if(name==="index.html"||name==="index.txt"||name==="_next"||name.startsWith("__next"))await cp(resolve("out",name),resolve(target,name),{recursive:true,force:true});
const index=resolve(target,"index.html");let home=await readFile(index,"utf8");
if(!home.includes("DigiRise")||!home.includes("nexto-section")||home.includes("css/redesign.css"))throw Error("Nexto cutover missing");
function secureHtml(home){
const hashes=[...new Set([...home.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!/(?:^|\s)src\s*=/.test(m[1])&&m[2].length).map(m=>"'sha256-"+createHash("sha256").update(m[2],"utf8").digest("base64")+"'"))];
const csp=["default-src 'self'","script-src 'self' "+hashes.join(" "),"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","font-src 'self' https://fonts.gstatic.com","img-src 'self' data:","connect-src 'self'","object-src 'none'","base-uri 'self'","form-action 'self'","frame-src https://tawk.to"].join("; ");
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
const sitemapPath=resolve(target,"sitemap.xml");const sitemap=await readFile(sitemapPath,"utf8");await writeFile(sitemapPath,sitemap.replace('</urlset>','<url><loc>https://digiriseindia.tech/pricing/</loc></url>\n</urlset>'));
// A static export cannot confirm that the legacy audit endpoint is deployed.
const leadPath=resolve(target,"leads/index.html");
let lead=await readFile(leadPath,"utf8");
const start=lead.indexOf("document.getElementById('auditForm').addEventListener");
const end=lead.indexOf("</script>",start);
if(start<0||end<0||!lead.slice(start,end).includes("Simulated POST response"))throw Error("Reconcile legacy lead handler");
const crmEnabled=process.env.CF_PAGES_BRANCH==="main"&&process.env.DR_PUBLIC_CRM_ENABLED==="true";
lead=lead.slice(0,start)+lead.slice(end);
lead=lead.replace("100% Privacy Guaranteed. No spam, ever.","Review your inquiry before sending it.")
.replace("Get My Free Audit →","Prepare email inquiry →")
.replace('<form id="auditForm"', '<p role="note">'+(crmEnabled?'You can prepare an inquiry by email or choose secure submission after verification.':'This form prepares an email in your mail app; it does not submit data to a server.')+' <a href="/privacy/">Privacy notice</a>.</p><form method="post" data-dr-crm-enabled="'+crmEnabled+'" id="auditForm"')
.replace('name="email" placeholder="your@email.com" maxlength="254"','name="email" placeholder="your@email.com" maxlength="180"')
.replace('<button type="submit" class="btn-submit" id="submitBtn">','<div id="dr-secure-inquiry" hidden><p>Secure submission uses Cloudflare’s verification and stores your inquiry with DigiRise. If the CRM integration is enabled, your name and email may be sent to HubSpot for inquiry follow-up. No marketing, payment or account creation.</p><label><input type="checkbox" id="dr-inquiry-consent"> I have read the <a href="/privacy/">privacy notice</a> and agree to submit this inquiry for review.</label><button type="button" id="dr-verify-inquiry">Start security verification</button><div id="dr-turnstile"></div></div><button type="submit" class="btn-submit" id="submitBtn">')
.replace('<div id="formMsg" class="form-msg hidden"></div>','<div id="formMsg" class="form-msg hidden" role="status" aria-live="polite"></div><button type="button" id="dr-inquiry-email" hidden>Prepare email instead</button><noscript><p>JavaScript is required for secure submission. <a href="mailto:digiriseindia@gmail.com">Email DigiRise directly</a>.</p></noscript>')
.replace("</body>",'<script type="module" src="/js/dr-public-crm.mjs"></script></body>')
.replace("script-src 'self' 'unsafe-inline'; connect-src 'self' https:;","script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; connect-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; form-action 'none';");
if(!lead.includes('id="dr-inquiry-consent"')||!lead.includes('dr-public-crm.mjs')||lead.includes('Simulated POST response'))throw Error("Secure inquiry assembly failed");
await writeFile(leadPath,lead);
await reconcileLegacyPricing(target);
const legacyAuditDigest=await stageLegacyAuditPromotions(target);
// Explicit owner-approved narrow static Privacy + Tawk release; no GRIS provider integration.
const fontFaces=[];for(const file of (await paths(resolve(target,"_next/static/chunks"))).filter(p=>p.endsWith(".css"))){const css=await readFile(file,"utf8");for(const match of css.matchAll(/@font-face\{font-family:DM Sans;[^}]+\}/g))fontFaces.push(match[0].replaceAll("../media/","/_next/static/media/"));}
if(!fontFaces.length)throw Error("Missing shared local DM Sans font");
const privacyHtml=renderNarrowPrivacy({fontFaces:fontFaces.join("\n")});const privacyDir=resolve(target,"privacy");await mkdir(privacyDir,{recursive:false});await writeFile(resolve(privacyDir,"index.html"),privacyHtml,{flag:"wx"});
const legalPages=renderPublicLegalPack({fontFaces:fontFaces.join("\n")});
if(legalPages.size+1!==PUBLIC_LEGAL_LINKS.length)throw Error("Public legal route registry mismatch");
for(const [name,html] of legalPages){
 if(!/^legal\/(?:[a-z-]+\/)?index\.html$/.test(name)||html.includes("DR-GRIS-UNAPPROVED-POLICY-DRAFT"))throw Error("Invalid public legal document: "+name);
 const destination=resolve(target,name);await mkdir(resolve(destination,".."),{recursive:true});await writeFile(destination,html,{flag:"wx"});
}
const mapBefore=await readFile(sitemapPath,"utf8");
const legalUrls=PUBLIC_LEGAL_LINKS.map(([,href])=>"https://www.digiriseindia.tech"+href);
if(!mapBefore.includes("</urlset>")||legalUrls.some(url=>mapBefore.includes("<loc>"+url+"</loc>")))throw Error("Reconcile legal sitemap");
await writeFile(sitemapPath,mapBefore.replace("</urlset>",legalUrls.map(url=>"<url><loc>"+url+"</loc></url>").join("\n")+"\n</urlset>"));
await cp(new URL("../lib/narrow-public-support.mjs",import.meta.url),resolve(target,"js/dr-narrow-support-config.mjs"));
await cp(new URL("../components/narrow-support.css",import.meta.url),resolve(target,"css/dr-narrow-support.css"));
// Legacy public pages use only opt-in link opening; no third-party script, preload, or iframe.
for(const file of await paths(target)){
 if(!file.endsWith('.html')||file.includes(sep+'_next'+sep))continue;
 const route='/'+relative(target,file).split(sep).join('/').replace(/\/index\.html$/,'/');
 if(!isLegacySupportPath(route))continue;
 let html=await readFile(file,'utf8');if(!/<\/head>/i.test(html)||!/<\/body>/i.test(html)||html.includes('data-dr-narrow-support'))throw Error('Legacy support insertion failed: '+route);
 const support='<aside class="dr-public-support" data-dr-narrow-support aria-label="DigiRise support"><div><strong>Need help?</strong><p>Support and feedback are available by email. If you choose Tawk chat, your browser connects to the external support provider; human replies depend on availability.</p></div><nav aria-label="Email support"><a href="mailto:digiriseindia@gmail.com">Support / feedback email</a></nav>'+renderLegalFooterLinks()+'</aside>';
 html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/css/dr-narrow-support.css"></head>').replace(/<\/body>/i,support+'<script type="module" src="/js/dr-narrow-support.mjs"></script></body>');await writeFile(file,html);
}
// Non-main Cloudflare previews must not be indexed; runtime host check independently prevents provider traffic.
if(process.env.CF_PAGES_BRANCH&&process.env.CF_PAGES_BRANCH!=="main"){
 const previewPath=resolve(target,"_headers");const existing=await readFile(previewPath,"utf8").catch(e=>{if(e.code==="ENOENT")return "";throw e;});
 await writeFile(previewPath,previewNoindexHeaders(existing));
}
// Preserve the existing PWA route tree; cache the exported hashed resources for offline first return.
const sw=resolve(target,"sw.js");const original=await readFile(sw,"utf8");if(!original.includes("const CACHE_VERSION = 21;"))throw Error("Reconcile PWA cache version");async function paths(dir){const result=[];for(const entry of await readdir(dir,{withFileTypes:true})){const full=resolve(dir,entry.name);if(entry.isDirectory())result.push(...await paths(full));else result.push(full);}return result;}
const nextAssets=(await paths(resolve(target,"_next/static"))).filter(p=>/\.(js|css|woff2?)$/.test(p)).map(p=>p.slice(target.length));
const premiumAssets=(await paths(resolve(target,"assets/premium"))).filter(p=>p.endsWith(".svg")).map(p=>p.slice(target.length));
const portfolioAssets=["proj-3.webp","proj-2.webp","proj-lalsweets.webp","proj-5.webp","proj-4.webp"].map(p=>"/assets/projects/"+p);
for(const path of portfolioAssets)await readFile(resolve(target,"."+path));
const toolDigest=createHash("sha256");for(const file of (await paths(resolve(target,"tools"))).sort()){toolDigest.update(relative(target,file).split(sep).join("/")).update("\0").update(await readFile(file));}
const cacheVersion="22-"+createHash("sha256").update(await readFile(resolve(target,"assets/brand/logo-header-192.webp"))).update(await readFile(resolve(target,"icon-512.png"))).update(toolDigest.digest("hex")).update(legacyAuditDigest).update(original).update(home).update(pricingHtml).update(privacyHtml).update([...legalPages].map(([p,html])=>p+html).join('\n')).update(await readFile(resolve(target,"js/dr-narrow-support.mjs"))).update(await readFile(resolve(target,"js/dr-narrow-support-config.mjs"))).update(lead).update(await readFile(resolve(target,"js/dr-public-crm.mjs"))).digest("hex").slice(0,12);
let worker=original.replace("const SHELL_ASSETS = [","const SHELL_ASSETS = [\n  '/pricing/',\n  '/pricing.html',\n  '/privacy/',\n  '/legal/',").replace("const CACHE_VERSION = 21;","const CACHE_VERSION = "+JSON.stringify(cacheVersion)+";").replace("const STATIC_ASSETS = [","const STATIC_ASSETS = ["+[...nextAssets,...premiumAssets,...portfolioAssets].map(a=>JSON.stringify(a)).join(",")+",");
worker=worker.replace("if (event.request.method !== 'GET') return;","if (event.request.method !== 'GET') return;").replace("const url = new URL(event.request.url);","const url = new URL(event.request.url);\n  if (url.origin === self.location.origin && (url.pathname.startsWith('/api/') || url.pathname.startsWith('/leads/'))) return;").replace(/return cached \|\| networkFetch;/,"return cached || networkFetch.then(res => res || new Response('Unavailable offline', {status:503}));");
await writeFile(sw,worker);
console.log("Staged static Nexto homepage with preserved legacy route tree in apps/website/release; no deployment.");
