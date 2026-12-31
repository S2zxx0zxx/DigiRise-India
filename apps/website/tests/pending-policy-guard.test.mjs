import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {relative} from "node:path";
import {assertNoPendingPolicyArtifact} from "../scripts/pending-policy-guard.mjs";
import {releaseFiles} from "../scripts/stage-measurement.mjs";
test("unapproved policy routes and draft marker fail closed; editorial routes remain allowed",()=>{
 for(const route of ["privacy/index.html","privacy-policy.html","Terms-and-Conditions.html","legal/customer.html","refund-policy/index.html","cancellation/index.html","delivery-policy.html","legal\\privacy.html"]){
  assert.throws(()=>assertNoPendingPolicyArtifact(route,"placeholder"),/not approved/);
 }
 assert.throws(()=>assertNoPendingPolicyArtifact("assets/policy-draft.txt",Buffer.from("DR-GRIS-UNAPPROVED-POLICY-DRAFT")),/Unapproved customer policy draft/);
 for(const route of ["blog/privacy-policy.html","index.html","pricing/index.html",".well-known/dnt-policy.txt"])assert.doesNotThrow(()=>assertNoPendingPolicyArtifact(route,"Existing public content"));
});
test("owner policy pack stays unpublished and current staged release has no pending policies or draft copy",async()=>{
 const draft=await readFile(new URL("../../../docs/engineering/DR-GRIS-payu-policy-owner-review.md",import.meta.url),"utf8");
 assert.match(draft,/DR-GRIS-UNAPPROVED-POLICY-DRAFT/);
 assert.match(draft,/Pending concrete owner decisions and provider verification/);
 assert.match(draft,/No approved version/);
 const files=await releaseFiles("release");
 assert.ok(files.length>0);
 for(const file of files){const bytes=await readFile(file);assert.doesNotThrow(()=>assertNoPendingPolicyArtifact(relative("release",file),bytes),file); }
});
