import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {narrowPrivacyApproval,narrowPrivacyPath,narrowNoticeVersion} from "../scripts/narrow-privacy-approval.mjs";
import {prepareApprovedNarrowPrivacy,renderNarrowPrivacy,assertStagedPolicyArtifact} from "../scripts/narrow-privacy-release.mjs";
import {assertNoPendingPolicyArtifact} from "../scripts/pending-policy-guard.mjs";
const config={origin:"https://fixture.invalid",turnstileSiteKey:"fixture-key-123",calendlyUrl:"https://calendly.com/fixture/event"};
const evidence=Object.fromEntries(["ownerApproval","gatewayStagingEvidence","hubspotContactOnlyEvidence","bookingEventEvidence","retentionProcedureEvidence","privacyRightsEvidence","providerTransferReview","lawApplicabilityReview","formNoticeVersionEvidence","noUnapprovedEmailEvidence","cookieNetworkInventoryEvidence"].map(k=>[k,"synthetic fixture evidence "+k]));
const fixture=()=>{const a={version:narrowNoticeVersion,effectiveDate:"2027-01-01",publicAddressRequired:false,grievanceProcess:"Synthetic example contact process",transferSummary:"Synthetic example transfer summary",bookingRetention:"Synthetic example booking retention",technicalRetention:"Synthetic example technical retention",profile:"contact-only-crm-voluntary-booking",retentionRule:"review-90d-delete-12mo-unused",marketing:false,noAutoEmail:true,retentionProcedureReady:true,config,evidence};a.pageSha256=createHash("sha256").update(renderNarrowPrivacy(a)).digest("hex");return a;};
test("default narrow approval null cannot stage or release any privacy route",()=>{
 assert.equal(narrowPrivacyApproval,null);assert.equal(prepareApprovedNarrowPrivacy(config),null);
 assert.throws(()=>assertStagedPolicyArtifact(narrowPrivacyPath,Buffer.from("not approved"),null));
});
test("only exact reviewed bytes can pass the separately scoped path, all other policy paths remain denied",()=>{
 const approved=prepareApprovedNarrowPrivacy(config,fixture());assert.ok(prepareApprovedNarrowPrivacy({},fixture()));assert.match(approved.bytes.toString(),/Satyam Kumar/);assert.match(approved.bytes.toString(),/12 months since the last relevant contact/);assert.doesNotMatch(approved.bytes.toString(),/DR-GRIS-UNAPPROVED-POLICY-DRAFT/);
 assert.throws(()=>assertNoPendingPolicyArtifact(narrowPrivacyPath,approved.bytes));
 assert.doesNotThrow(()=>assertStagedPolicyArtifact(narrowPrivacyPath,approved.bytes,approved));
 for(const path of ["privacy.html","privacy-policy/index.html","terms/index.html","legal/index.html","refund/index.html"])assert.throws(()=>assertStagedPolicyArtifact(path,approved.bytes,approved));
 assert.throws(()=>assertStagedPolicyArtifact(narrowPrivacyPath,Buffer.concat([approved.bytes,Buffer.from("x")]),approved));
});
test("configuration drift, missing evidence and content approval hash fail closed",()=>{
 const a=fixture();for(const drift of [{origin:"https://other.invalid"},{tallyPartner:"fixture"},{tawk:"fixture"},{measurement:true},{marketing:true},{payments:true}])assert.throws(()=>prepareApprovedNarrowPrivacy({...config,...drift},a));
 assert.throws(()=>prepareApprovedNarrowPrivacy(config,{...a,pageSha256:"0".repeat(64)}));
 assert.throws(()=>prepareApprovedNarrowPrivacy(config,{...a,retentionProcedureReady:false}));
 assert.throws(()=>prepareApprovedNarrowPrivacy(config,{...a,evidence:{...a.evidence,retentionProcedureEvidence:""}}));
});
