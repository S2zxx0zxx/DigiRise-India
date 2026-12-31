import { readdir, readFile, writeFile } from "node:fs/promises";
import {createHash} from "node:crypto";
import { join, relative } from "node:path";

const CANONICAL = "https://www.digiriseindia.tech";
const sections = Object.freeze({
  industries: "/#services", services: "/#services", packages: "/pricing/",
  projects: "/#showcase", "ai-tools": "/tools/", "roi-calc": "/tools/roi-calculator/",
  audit: "/leads/", faq: "/#faq", contact: "/#contact",
});
const descriptions = {
  "tools/roi-calculator/index.html": "Estimate advertising revenue and return on ad spend with your own campaign assumptions.",
  "tools/ad-copy-generator/index.html": "Create local advertising copy drafts from customizable templates for your business.",
  "tools/website-speed-checker/index.html": "Check publicly accessible website performance using Google PageSpeed Insights when available.",
  "tools/ad-budget-calculator/index.html": "Explore estimated advertising budgets and campaign outcomes using stated assumptions.",
  "blog/website-cost-india-2025.html": "Explore website development costs in India, project scope and factors that affect the final quotation.",
};
const noIndex = new Set(["404.html", "offline.html", "share.html", "leads/index.html"]);
function routeFor(file) {
  return file === "index.html" ? "/" : "/" + file.replace(/\/index\.html$/, "/");
}
const attr = (name, val) => new RegExp(`\\b${name}\\s*=\\s*(["'])${val}\\1`, "i");
function normalizeHref(href, ids, route) {
  if (href === "blog/" || href === "/DigiRise-India/blog/") return "/blog/";
  const full = href.match(/^(?:https:\/\/(?:www\.)?digiriseindia\.tech)?\/#([\w-]+)$/);
  if (full && Object.hasOwn(sections, full[1])) return sections[full[1]];
  const local = href.match(/^#([\w-]+)$/);
  if (route !== "/" && local && !ids.has(local[1]) && Object.hasOwn(sections, local[1])) return sections[local[1]];
  return href;
}
export function reconcileHtml(html, file) {
  const route = routeFor(file);
  const ids = new Set([...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]));
  let out = html.replace(/(<a\b[^>]*?\bhref\s*=\s*)(["'])([^"']*)(\2)/gi,
    (all, prefix, quote, value) => prefix + quote + normalizeHref(value, ids, route) + quote);
  // Canonical host consistency, not broad URL replacement in longform content.
  out = out.replace(/<(?:link|meta)\b[^>]*>/gi, tag => {
    if (attr("rel", "canonical").test(tag) || attr("property", "og:url").test(tag) ||
        attr("name", "twitter:url").test(tag) || attr("rel", "alternate").test(tag)) {
      return tag.replace(/https:\/\/digiriseindia\.tech(?=\/|["'])/g, CANONICAL);
    }
    return tag;
  });
  if (!noIndex.has(file) && !/<link\b[^>]*\brel\s*=\s*["']canonical["']/i.test(out))
    out = out.replace(/<\/head>/i, `<link rel="canonical" href="${CANONICAL}${route}"></head>`);
  if (descriptions[file] && !/<meta\b[^>]*\bname\s*=\s*["']description["']/i.test(out))
    out = out.replace(/<\/head>/i, `<meta name="description" content="${descriptions[file]}"></head>`);
  if (noIndex.has(file) && !/<meta\b[^>]*\bname\s*=\s*["']robots["']/i.test(out))
    out = out.replace(/<\/head>/i, '<meta name="robots" content="noindex, nofollow"></head>');
  // Legacy tool/error pages are independent HTML, not Nexto output. Block inline
  // scripts except exact embedded blocks; no inline event attributes permitted.
  if ((file.startsWith("tools/") || file==="offline.html" || file==="404.html") &&
      !/<meta\b[^>]*\bhttp-equiv\s*=\s*["']Content-Security-Policy["']/i.test(out)) {
    const hashes=[...new Set([...out.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
      .filter(m=>!/(?:^|\s)src\s*=/.test(m[1])&&m[2].length)
      .map(m=>"'sha256-"+createHash("sha256").update(m[2],"utf8").digest("base64")+"'"))];
    // Public metadata analyzer explicitly fetches a visitor-selected URL; omit
    // credentials in its handler. Restrict other pages to needed API hosts.
    const connect=file==="tools/index.html"?" https:":file==="tools/website-speed-checker/index.html"?" https://www.googleapis.com":"";
    const csp=["default-src 'self'","script-src 'self' "+hashes.join(" "),"script-src-attr 'none'","style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","font-src 'self' https://fonts.gstatic.com","img-src 'self' data:","connect-src 'self'"+connect,"object-src 'none'","base-uri 'none'","form-action 'self'"].join("; ");
    const charset=out.match(/<meta\s+charset=["'][^"']+["']\s*\/?\s*>/i);
    if(charset)out=out.replace(charset[0],charset[0]+'<meta http-equiv="Content-Security-Policy" content="'+csp+'">');
    else out=out.replace(/<head(?:\s[^>]*)?>/i,m=>m+'<meta http-equiv="Content-Security-Policy" content="'+csp+'">');
  }
  return out;
}
async function allFiles(root, dir=root) {
  const result=[];
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const p=join(dir,entry.name);
    if (entry.isDirectory() && entry.name!=="_next") result.push(...await allFiles(root,p));
    else if (entry.isFile()) result.push(p);
  }
  return result;
}
export async function reconcilePublicIntegrity(root) {
  const files=await allFiles(root);
  for(const path of files.filter(p=>p.endsWith(".html"))) {
    const original=await readFile(path,"utf8");
    const output=reconcileHtml(original,relative(root,path));
    if(output!==original) await writeFile(path,output);
  }
  for(const name of ["sitemap.xml","robots.txt","meta/feed.xml","meta/mcp.json","meta/ai.txt","llms.txt"]) {
    const path=join(root,name);
    let value=await readFile(path,"utf8");
    value=value.replace(/https:\/\/digiriseindia\.tech(?=\/|\s|["'<])/g,CANONICAL);
    if(name==="meta/mcp.json"||name==="meta/ai.txt") value=value.replaceAll("/meta/llms.txt","/llms.txt");
    if(name==="meta/mcp.json") {
      const parsed=JSON.parse(value); delete parsed.contact.whatsapp; value=JSON.stringify(parsed,null,2)+"\n";
    }
    await writeFile(path,value);
  }
  const path=join(root,"manifest.json");
  const m=JSON.parse(await readFile(path,"utf8"));
  for (const shortcut of m.shortcuts||[]) {
    if(shortcut.short_name==="Audit"){shortcut.url="/leads/";shortcut.description="Request a digital audit";}
    else if(shortcut.short_name==="Packages")shortcut.url="/pricing/";
    else if(shortcut.short_name==="Contact")shortcut.url="/#contact";
  }
  await writeFile(path,JSON.stringify(m,null,2)+"\n");
}
