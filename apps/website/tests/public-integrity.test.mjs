import test from "node:test";
import assert from "node:assert/strict";
import {reconcileHtml} from "../scripts/public-integrity.mjs";
test("old nested navigation reaches existing deployed surfaces",()=>{
 const s='<html><head></head><body><a href="blog/">Blog</a><a href="#industries">Services</a><a href="https://digiriseindia.tech/#packages">Plans</a><a href="#projects">Work</a><a href="#ai-tools">Tools</a><a href="#roi-calc">ROI</a><a href="#audit">Audit</a><a href="#faq">FAQ</a></body></html>';
 const out=reconcileHtml(s,"locations/kolkata/index.html");
 for (const href of ["/blog/","/#services","/pricing/","/#showcase","/tools/","/tools/roi-calculator/","/leads/","/#faq"]) assert.ok(out.includes('href="'+href+'"'),href);
 assert.match(out,/https:\/\/www\.digiriseindia\.tech\/locations\/kolkata\//);
});
test("actual local anchors preserved, private-ish fallback excluded from index",()=>{
 const s='<head></head><section id="faq"></section><a href="#faq">FAQ</a>';
 assert.match(reconcileHtml(s,"leads/index.html"),/href="#faq"/);
 assert.match(reconcileHtml(s,"leads/index.html"),/noindex, nofollow/);
 assert.doesNotMatch(reconcileHtml(s,"leads/index.html"),/rel="canonical"/);
});
test("canonical host normalizes existing tag with no duplicate and metadata is honest",()=>{
 const out=reconcileHtml('<head><link rel="canonical" href="https://digiriseindia.tech/tools/roi-calculator/"></head>',"tools/roi-calculator/index.html");
 assert.equal((out.match(/rel="canonical"/g)||[]).length,1);
 assert.match(out,/www\.digiriseindia\.tech/);assert.match(out,/name="description"/);
});
test("tool policies hash embedded JS, deny inline handlers and keep scripts self-scoped",()=>{
 const out=reconcileHtml('<head><meta charset="utf-8"><script>window.example=1;</script></head>',"tools/website-speed-checker/index.html");
 assert.match(out,/script-src 'self' 'sha256-[^']+'/);
 assert.match(out,/script-src-attr 'none'/);
 assert.match(out,/connect-src 'self' https:\/\/www\.googleapis\.com/);
});

import {previewIndexingHeaders} from "../scripts/preview-indexing.mjs";
test("Cloudflare preview indexing guard is preview-only and preserves scoped headers",()=>{
 const h="/*\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n\n/leads/*\n  X-Robots-Tag: noindex, nofollow\n";
 assert.equal(previewIndexingHeaders(h,{}),h);
 assert.equal(previewIndexingHeaders(h,{CF_PAGES:"1",CF_PAGES_BRANCH:"main"}),h);
 const p=previewIndexingHeaders(h,{CF_PAGES:"1",CF_PAGES_BRANCH:"feat/example"});
 assert.match(p,/\/\*\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n  X-Robots-Tag: noindex, nofollow/);
 assert.match(p,/\/leads\/\*\n  X-Robots-Tag: noindex, nofollow/);
 assert.throws(()=>previewIndexingHeaders(h,{CF_PAGES:"1"}),/branch missing/);
 assert.equal(previewIndexingHeaders(p,{CF_PAGES:"1",CF_PAGES_BRANCH:"feat/example"}),p);
});

import {readFileSync,readdirSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
function publicHtml(dir){
 const paths=[];
 for(const entry of readdirSync(dir,{withFileTypes:true})){
  const path=join(dir,entry.name);
  if(entry.isDirectory()) paths.push(...publicHtml(path));
  else if(entry.isFile()&&entry.name.endsWith(".html")) paths.push(path);
 }
 return paths;
}
test("legacy public routes never claim a named payment gateway before merchant verification",()=>{
 const root=fileURLToPath(new URL("../../../public/",import.meta.url));
 const pages=publicHtml(root);
 let reviewed=0;
 for(const page of pages){
  const html=readFileSync(page,"utf8");
  assert.doesNotMatch(html,/"paymentAccepted"\s*:\s*"[^"]*(?:Razorpay|PayU)\b/i,page);
  assert.doesNotMatch(html,/(?:UPI, bank transfer, aur Razorpay se payment accept|UPI, bank transfer aur Razorpay accepted)/i,page);
  if(html.includes("Payment schedule aur available payment methods written proposal mein confirm hote hain.")){
   reviewed++;
   const scripts=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
   assert.ok(scripts.length,page);
   for(const script of scripts) assert.doesNotThrow(()=>JSON.parse(script[1]),page);
  }
 }
 assert.equal(reviewed,20,"legacy commercial FAQ inventory");
 const educational=readFileSync(join(root,"blog/whatsapp-se-online-business-kaise-shuru-karein-2026.html"),"utf8");
 assert.match(educational,/Razorpay Payment Link/,"third-party editorial example remains intact");
});
