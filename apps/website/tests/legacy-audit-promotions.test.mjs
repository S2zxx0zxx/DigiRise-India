import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {normalizeAuditPromotionsHtml} from "../scripts/legacy-audit-promotions.mjs";
test("only live audit promotion labels and explicit callouts change; editorial, prices and destinations stay",()=>{
 const html='<article><p>Historical package ₹3,499; Free Digital Audit (worth ₹3,499).</p></article><a href="/#audit" class="nav">Free Audit</a><a href="mailto:digiriseindia@gmail.com?subject=Free%20audit">Free Audit Lo →</a><a href="/pricing/">Foundation ₹24,999</a><a href="https://example.org/article">Free Audit book</a><h3>💰 Free Meta Ads Audit Lo — Worth ₹3,499!</h3>';
 const out=normalizeAuditPromotionsHtml(html);
 assert.match(out,/<p>Historical package ₹3,499; Free Digital Audit \(worth ₹3,499\)\.<\/p>/);
 assert.match(out,/<a href="\/#audit" class="nav">Audit inquiry<\/a>/);
 assert.match(out,/<a href="mailto:digiriseindia@gmail.com\?subject=Free%20audit">Request an audit review →<\/a>/);
 assert.match(out,/<a href="\/pricing\/">Foundation ₹24,999<\/a>/);
 assert.match(out,/<a href="https:\/\/example.org\/article">Free Audit book<\/a>/);
 assert.match(out,/<h3>Discuss a Meta Ads audit<\/h3>/);
 assert.equal(normalizeAuditPromotionsHtml(out),out);
});
test("staged legacy audit promotion calls, manifest shortcut and privacy/contact routing are truthful",async()=>{
 for(const path of ["release/blog/canva-se-professional-posts-2026.html","release/blog/meta-ads-kaise-chalayein-2026.html","release/blog/google-my-business-setup-2025.html","release/case-studies/kirtilals/index.html","release/locations/kolkata/index.html"]){
   const html=await readFile(path,"utf8");
   for(const [,attrs,body] of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)){
     if(/href=["\'][^"\']*(?:#audit|\/leads\/|mailto:digiriseindia@gmail\.com)/i.test(attrs))assert.doesNotMatch(body.replace(/<[^>]*>/g," ").trim(),/Free (?:Digital )?Audit|₹3,499/i);
   }
   assert.match(html,/Audit inquiry|audit review/i);
   assert.match(html,/href="\/privacy\/"/);assert.match(html,/href="\/legal\/refunds\/"/);
 }
 const nextgen=await readFile("release/js/nextgen.js","utf8"),ios=await readFile("release/js/ios26.js","utf8");
 assert.doesNotMatch(nextgen+ios,/₹3,499|Free Audit Claim Karo|Usually replies in 10 min/);
 assert.match(nextgen,/Prepare an inquiry by email/);
 const manifest=JSON.parse(await readFile("release/manifest.json","utf8"));
 const shortcut=manifest.shortcuts.find(s=>s.short_name==="Audit");
 assert.equal(shortcut.name,"Audit inquiry");assert.equal(shortcut.url,"/?shortcut=audit#audit");
 const lead=await readFile("release/leads/index.html","utf8");
 assert.match(lead,/data-dr-crm-enabled="(?:true|false)"/);assert.match(lead,/\/js\/dr-public-crm\.mjs/);
});
