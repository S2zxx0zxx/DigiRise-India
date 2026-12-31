import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {PUBLIC_LEGAL_LINKS} from "../lib/public-legal-links.mjs";
import {renderPublicLegalPack} from "../scripts/public-legal-render.mjs";
import {renderNarrowPrivacy} from "../scripts/narrow-support-privacy.mjs";
import {BOOKING_URL} from "../lib/narrow-public-support.mjs";
const pathFor=(href)=>href.slice(1)+"index.html";
test("nine distinct legal routes, each with all nine footer links and self canonical",async()=>{
 assert.equal(PUBLIC_LEGAL_LINKS.length,9);assert.equal(new Set(PUBLIC_LEGAL_LINKS.map(([,url])=>url)).size,9);
 const pack=renderPublicLegalPack();assert.equal(pack.size,8);
 for(const [,url] of PUBLIC_LEGAL_LINKS){
  const html=await readFile("release/"+pathFor(url),"utf8");
  assert.ok(html.includes('href="https://www.digiriseindia.tech'+url+'"'),url);
  assert.equal((html.match(/<h1>/g)||[]).length,1,url);
  assert.ok(html.includes('aria-label="Legal documents"'),url);
  for(const [,link] of PUBLIC_LEGAL_LINKS)assert.ok(html.includes('href="'+link+'"'),url+" -> "+link);
  assert.doesNotMatch(html,/DR-GRIS-UNAPPROVED-POLICY-DRAFT|PRIVATE OWNER REVIEW|TBD|placeholder|<script\b|<iframe\b|<form\b/i);
  const style=html.match(/<style>([\s\S]+)<\/style>/)[1];
  assert.ok(html.includes("sha256-"+createHash("sha256").update(style).digest("base64")),url);
  if(url!=="/legal/"&&url!=="/privacy/"){
   assert.match(html,/aria-label="On this page"/);
   for(const [,id] of html.matchAll(/href="#([a-z0-9-]+)"/g))assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,url+"#"+id);
  }
 }
 const sitemap=await readFile("release/sitemap.xml","utf8");for(const [,url] of PUBLIC_LEGAL_LINKS)assert.equal(sitemap.split("<loc>https://www.digiriseindia.tech"+url+"</loc>").length,2);
});
test("approved policy limits stay factual; no unsupported payments/account deletion/certification",()=>{
 const pages=renderPublicLegalPack(),refund=pages.get("legal/refunds/index.html"),payments=pages.get("legal/payments/index.html"),rights=pages.get("legal/data-rights/index.html"),access=pages.get("legal/accessibility/index.html");
 assert.match(refund,/No charge is due before written scope approval/);assert.match(refund,/deduct the value of completed work and previously agreed unrecoverable external costs/);assert.match(refund,/original payment channel/);assert.match(refund,/statutory customer rights/);
 assert.match(payments,/Live online checkout is not enabled/);assert.match(rights,/does not offer customer account registration or automated account deletion/);assert.match(rights,/12 months after the last relevant contact/);
 assert.match(access,/not a claim of certified compliance/);assert.match(access,/digiriseindia@gmail.com/);
 assert.match(renderNarrowPrivacy(),/Calendly/);assert.match(renderNarrowPrivacy(),/Google Meet/);assert.equal(BOOKING_URL,"https://calendly.com/theliquidlounge-co/30min");
});
test("all homepage/pricing and applicable legacy footer policy links; contextual lead and booking source",async()=>{
 for(const path of ["release/index.html","release/pricing/index.html","release/leads/index.html","release/blog/index.html"]){
  const html=await readFile(path,"utf8");for(const [,url] of PUBLIC_LEGAL_LINKS)assert.ok(html.includes('href="'+url+'"'),path+" -> "+url);
  assert.match(html,/aria-label="Legal documents"/);
  assert.doesNotMatch(html,/<(?:script|iframe)\b[^>]+src=["'][^"']*(?:calendly\.com|tawk\.to)/i);
 }
 const lead=await readFile("release/leads/index.html","utf8");assert.match(lead,/does not submit data to a server\. <a href="\/privacy\/"/);
 const pricing=await readFile("release/pricing/index.html","utf8");assert.match(pricing,/aria-label="Service and payment policies"/);
});

test("public terms explicitly apply to the same DigiRise India Android website experience",async()=>{
 const rendered=renderPublicLegalPack().get("legal/website-terms/index.html");
 const staged=await readFile("release/legal/website-terms/index.html","utf8");
 for(const html of [rendered,staged]){
  assert.match(html,/These terms also apply to the DigiRise India Android app/);
  assert.match(html,/package tech\.digiriseindia\.app/);
  assert.match(html,/opens the same public website experience/);
  assert.match(html,/does not create a customer account, confirm an order or authorize a charge/);
  assert.match(html,/do not replace existing signed agreements or exclude rights/);
 }
});
