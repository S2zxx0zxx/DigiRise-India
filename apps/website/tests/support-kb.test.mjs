import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createSupportKnowledge} from "../lib/support-kb.mjs";
const registry=JSON.parse(await readFile(new URL("../lib/pricing.json",import.meta.url),"utf8"));
test("support knowledge uses all exact approved catalog rows and managed plan prices",()=>{
 const kb=createSupportKnowledge(registry),bySlug=new Map(kb.articles.map(a=>[a.slug,a]));
 assert.equal(kb.sourceVersion,registry.version);
 assert.equal(kb.publication,"draft-review-required");
 assert.equal(kb.articles.length,9+registry.wings.length);
 for(const service of registry.catalog)assert.ok(bySlug.get("catalog-"+service.wing.toLowerCase()).body.includes(service.name+" — ₹"+service.price.toLocaleString("en-IN")+" / "+service.unit));
 for(const plan of [registry.essentials,...registry.plans])assert.ok(bySlug.get("managed-plans").body.includes(plan.name+" — ₹"+plan.price.toLocaleString("en-IN")+"/month"));
 assert.ok(bySlug.get("support").body.includes("Never share OTPs"));
 assert.ok(bySlug.get("service-boundaries").body.includes("not guaranteed sales"));
 assert.ok(bySlug.get("quote").body.includes("does not automatically send it"));
});
test("rejects duplicate catalog rows and unreviewed wings",()=>{
 assert.throws(()=>createSupportKnowledge({...registry,catalog:[...registry.catalog,registry.catalog[0]]}),/identifiers/);
 assert.throws(()=>createSupportKnowledge({...registry,wings:[...registry.wings,"Unknown"]}),/Unreviewed/);
});

test("editorial support articles have a short hook, explicit headings and native block types",()=>{
 const kb=createSupportKnowledge(registry);
 assert.equal(kb.schemaVersion,2);
 for(const a of kb.articles){
  assert.ok(a.summary.length<240,a.slug);
  assert.equal(a.blocks[0].type,"paragraph");
  assert.equal(a.blocks[0].text,a.summary);
  assert.ok(a.blocks.filter(b=>b.type==="heading").length>=2,a.slug);
  assert.ok(a.blocks.every(b=>["heading","paragraph","list","steps","note"].includes(b.type)));
  assert.equal(a.blocks.at(-1).text,"Official service and pricing reference: https://www.digiriseindia.tech/pricing/");
  assert.equal(a.blocks.filter(b=>b.type==="heading"&&b.text==="Take the next step").length,1);
 }
 const faq=kb.articles.find(a=>a.slug==="faq");
 for(const [question,answer] of registry.faqs){
  assert.ok(faq.blocks.some(b=>b.type==="heading"&&b.text===question));
  assert.ok(faq.blocks.some(b=>b.type==="paragraph"&&b.text===answer));
 }
});
