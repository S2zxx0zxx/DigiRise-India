import {cp,rm,readdir,readFile,writeFile,mkdir} from "node:fs/promises";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import {reconcileLegacyPricing} from "./legacy-pricing.mjs";
const source=resolve("../../public"),target=resolve("release");
await rm(target,{recursive:true,force:true});await cp(source,target,{recursive:true});
for(const name of await readdir("out"))if(name==="index.html"||name==="index.txt"||name==="_next"||name.startsWith("__next"))await cp(resolve("out",name),resolve(target,name),{recursive:true,force:true});
const index=resolve(target,"index.html");let home=await readFile(index,"utf8");
if(!home.includes("DigiRise")||!home.includes("nexto-section")||home.includes("css/redesign.css"))throw Error("Nexto cutover missing");
function secureHtml(home){
const hashes=[...new Set([...home.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!/(?:^|\s)src\s*=/.test(m[1])&&m[2].length).map(m=>"'sha256-"+createHash("sha256").update(m[2],"utf8").digest("base64")+"'"))];
const measurement=/^GTM-[A-Z0-9]{4,16}$/.test(process.env.NEXT_PUBLIC_DR_GTM_ID||"");
const scripts=measurement?" https://www.googletagmanager.com https://www.clarity.ms https://*.clarity.ms":"";
const connections=measurement?" https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.clarity.ms https://clarity.ms":"";
const csp=["default-src 'self'","script-src 'self' "+hashes.join(" ")+scripts,"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","font-src 'self' https://fonts.gstatic.com","img-src 'self' data:"+connections,"connect-src 'self'"+connections,"object-src 'none'","base-uri 'self'","form-action 'self'"].join("; ");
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
lead=lead.slice(0,start)+`document.getElementById('auditForm').addEventListener('submit', function(e) {
  e.preventDefault();
  const fields = new FormData(this);
  const subject = "DigiRise audit inquiry";
  const body = Array.from(fields.entries()).map(([name,value]) => name+": "+String(value)).join("\\n");
  const message = document.getElementById('formMsg');
  message.textContent = "Your request has not been submitted. Review and send the email in your mail app.";
  message.className = "form-msg";
  window.location.href = "mailto:digiriseindia@gmail.com?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
});`+lead.slice(end);
lead=lead.replace("100% Privacy Guaranteed. No spam, ever.","Review your inquiry before sending it.").replace("Get My Free Audit →","Prepare email inquiry →").replace('<form id="auditForm"', '<p role="note">This form prepares an email in your mail app; it does not submit data to a server.</p><form id="auditForm"');
await writeFile(leadPath,lead);
await reconcileLegacyPricing(target);
// Preserve the existing PWA route tree; cache the exported hashed resources for offline first return.
const sw=resolve(target,"sw.js");const original=await readFile(sw,"utf8");if(!original.includes("const CACHE_VERSION = 21;"))throw Error("Reconcile PWA cache version");async function paths(dir){const result=[];for(const entry of await readdir(dir,{withFileTypes:true})){const full=resolve(dir,entry.name);if(entry.isDirectory())result.push(...await paths(full));else result.push(full);}return result;}
const nextAssets=(await paths(resolve(target,"_next/static"))).filter(p=>/\.(js|css|woff2?)$/.test(p)).map(p=>p.slice(target.length));
const premiumAssets=(await paths(resolve(target,"assets/premium"))).filter(p=>p.endsWith(".svg")).map(p=>p.slice(target.length));
const portfolioAssets=["proj-3.webp","proj-2.webp","proj-lalsweets.webp","proj-5.webp","proj-4.webp"].map(p=>"/assets/projects/"+p);
for(const path of portfolioAssets)await readFile(resolve(target,"."+path));
const cacheVersion="22-"+createHash("sha256").update(home).update(pricingHtml).digest("hex").slice(0,12);
let worker=original.replace("const SHELL_ASSETS = [","const SHELL_ASSETS = [\n  '/pricing/',\n  '/pricing.html',").replace("const CACHE_VERSION = 21;","const CACHE_VERSION = "+JSON.stringify(cacheVersion)+";").replace("const STATIC_ASSETS = [","const STATIC_ASSETS = ["+[...nextAssets,...premiumAssets,...portfolioAssets].map(a=>JSON.stringify(a)).join(",")+",");
worker=worker.replace("if (event.request.method !== 'GET') return;","if (event.request.method !== 'GET') return;").replace("const url = new URL(event.request.url);","const url = new URL(event.request.url);\n  if (url.origin === self.location.origin && (url.pathname.startsWith('/api/') || url.pathname.startsWith('/leads/'))) return;").replace(/return cached \|\| networkFetch;/,"return cached || networkFetch.then(res => res || new Response('Unavailable offline', {status:503}));");
await writeFile(sw,worker);
console.log("Staged static Nexto homepage with preserved legacy route tree in apps/website/release; no deployment.");
