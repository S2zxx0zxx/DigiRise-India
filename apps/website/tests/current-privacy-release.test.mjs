import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {currentPrivacyCandidate,renderCurrentPrivacy} from "../scripts/current-privacy-release.mjs";
import {currentPrivacyApproval} from "../scripts/current-privacy-approval.mjs";
import {privacyPublicLinkVersion} from "../lib/privacy-public-link.mjs";
import {assertStagedPolicyArtifact} from "../scripts/narrow-privacy-release.mjs";
const evidence=Object.fromEntries(["ownerExactNoticeApproval","hostingEvidence","actualConfigEvidence","leadOnlyApplicableLawReview","retentionReviewEvidence","externalBookingEvidence","grievanceContactEvidence","technicalRetentionCriteriaEvidence"].map(k=>[k,"synthetic fixture "+k]));
const fixture=()=>{const a={profile:"current-vercel-email-inquiry-voluntary-booking",canonicalHostProvider:"vercel",operator:"Satyam Kumar",retentionRule:"review-90d-delete-12mo-unused",addressRequired:false,effectiveDate:"2027-01-01",evidence};a.pageSha256=createHash("sha256").update(renderCurrentPrivacy(a)).digest("hex");return a};
test("review notice true scope and default no published route or dangling link",()=>{
 assert.equal(currentPrivacyApproval,null);assert.equal(privacyPublicLinkVersion,null);assert.equal(currentPrivacyCandidate({}),null);
 assert.throws(()=>currentPrivacyCandidate({},null,"DR-LEADS-001"));
 const html=renderCurrentPrivacy({review:true}).toString();for(const x of ["Satyam Kumar","Satzzxzxx","currently delivered by Vercel","Public online CRM intake","12 months after the last relevant contact","90 days","DR-GRIS-UNAPPROVED-POLICY-DRAFT","noindex,nofollow,noarchive"])assert.ok(html.includes(x),x);
 assert.doesNotMatch(html,/<script\b|<form\b|<iframe\b/i);
 assert.throws(()=>assertStagedPolicyArtifact("privacy/index.html",html,null));
});
test("static-only exact approved content cannot silently enable other provider flows",()=>{
 const a=fixture(),approved=currentPrivacyCandidate({},a,"DR-LEADS-001");
 assert.equal(approved.path,"privacy/index.html");
 assert.throws(()=>currentPrivacyCandidate({},a,null));
 assert.doesNotThrow(()=>assertStagedPolicyArtifact("privacy/index.html",approved.bytes,approved));
 for(const field of ["origin","turnstileSiteKey","tawk","whatsapp","helpCenter","tallyPartner","tallyFeedback","measurement","payments","marketing"])assert.throws(()=>currentPrivacyCandidate({[field]:"unapproved"},a,"DR-LEADS-001"),field);
 assert.throws(()=>currentPrivacyCandidate({calendlyUrl:"https://calendly.com/other/event"},a,"DR-LEADS-001"));
 assert.ok(currentPrivacyCandidate({calendlyUrl:"https://calendly.com/theliquidlounge-co/30min"},a,"DR-LEADS-001"));
 assert.throws(()=>currentPrivacyCandidate({}, {...a,pageSha256:"0".repeat(64)},"DR-LEADS-001"));
 assert.throws(()=>assertStagedPolicyArtifact("terms/index.html",approved.bytes,approved));
});
test("native link wiring is present and staged link marker is exact; current default stays off",async()=>{
 for(const path of ["components/templates/nexto/sections/Footer.tsx","components/templates/nexto/sections/InquiryForm.tsx","components/pricing/PricingExperience.tsx","components/intake/GuestRequestForm.tsx"])assert.match(await readFile(new URL("../"+path,import.meta.url),"utf8"),/<PrivacyNoticeLink/);
 const legacy=await readFile(new URL("../../../public/leads/index.html",import.meta.url),"utf8");assert.equal(legacy.split("<!-- DR-LEGAL-PRIVACY-LINK -->").length,2);
});
