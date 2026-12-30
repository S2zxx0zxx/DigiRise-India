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
