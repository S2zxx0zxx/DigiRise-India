import {readdir,readFile,writeFile} from "node:fs/promises";
import {resolve,relative,sep} from "node:path";
import {createHash} from "node:crypto";
// Only old public route surfaces and explicit audit promotion snippets. Preserve archived
// editorial paragraphs, current catalog, legal documents, forms, and anchor destinations.
const legacyRoute=path=>path==="404.html"||/^(blog|case-studies|compare|glossary|growth-partner-program|industries|locations)\//.test(path);
const auditDestination=href=>/#audit(?:$|[?&])|\/leads\/?(?:$|[?#])|^mailto:digiriseindia@gmail\.com\?.*audit/i.test(href);
const freeAudit=/(?:free\s+(?:(?:digital|website|meta\s+ads)\s+)?audit|audit\s+(?:free|worth)|₹\s*3,499)/i;
export function normalizeAuditPromotionsHtml(html){
  let out=html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi,(all,attrs,body)=>{
    const href=attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    const visible=body.replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
    if(!href||!auditDestination(href)||!freeAudit.test(visible))return all;
    const label=/^Free Audit$/i.test(visible)?"Audit inquiry":"Request an audit review →";
    // Preserve existing href/target/rel, navigation styling and destination; only the label changes.
    return "<a"+attrs+">"+label+"</a>";
  });
  out=out.replace(/<h3>💰 Free Meta Ads Audit Lo — Worth ₹3,499!<\/h3>/g,"<h3>Discuss a Meta Ads audit</h3>")
    .replace(/<strong>Honest advice — no sales pressure\. Worth ₹3,499 — bilkul FREE\.<\/strong>/g,"<strong>Request a review; scope, timing and any price are confirmed first.</strong>")
    .replace(/Plus: <strong>Free Digital Audit worth ₹3,499\.<\/strong>/gi,"For an audit review, ask about scope, timing and any charges before work begins.")
    .replace(/<p>DigiRise India aapka Google Business Profile <strong>free audit karega<\/strong> — aur agar needed ho toh complete optimize bhi\. Reviews strategy, photos optimization, keyword-rich description — sab kuch\. Worth ₹3,499 — aapke liye <strong>bilkul free<\/strong>\.<\/p>/g,"<p>Request a review of your Google Business Profile. Scope, availability and any charges will be confirmed before work begins.</p>")
    .replace(/<span([^>]*)>🆓 Free Audit<\/span>/g,"<span$1>Audit inquiry</span>")
    .replace(/<meta\b[^>]*>/gi,tag=>/(?:name|property)=["'](?:description|og:description|twitter:description)["']/i.test(tag)?tag.replace(/Free audit →/gi,"Audit inquiry →"):tag);
  return out;
}
async function walk(dir){
  const result=[];
  for(const entry of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
    if(entry.name==="_next")continue;
    const path=resolve(dir,entry.name);
    if(entry.isDirectory())result.push(...await walk(path));else if(entry.name.endsWith(".html"))result.push(path);
  }
  return result;
}
export async function stageLegacyAuditPromotions(target){
  let changed=0;const digest=createHash("sha256");
  for(const file of await walk(target)){
    const path=relative(target,file).split(sep).join("/");
    if(!legacyRoute(path))continue;
    const before=await readFile(file,"utf8"),after=normalizeAuditPromotionsHtml(before);
    if(after!==before){await writeFile(file,after);changed++;}
    digest.update(path).update("\0").update(after);
  }
  for(const path of ["js/nextgen.js","js/ios26.js","manifest.json"]){
    digest.update(path).update("\0").update(await readFile(resolve(target,path)));
  }
  console.log("LEGACY_AUDIT_PROMOTION_NOTICE_COUNT",changed);
  return digest.digest("hex");
}
