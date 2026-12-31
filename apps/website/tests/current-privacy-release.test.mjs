import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {currentPrivacyCandidate,renderCurrentPrivacy} from "../scripts/current-privacy-release.mjs";
import {currentPrivacyApproval} from "../scripts/current-privacy-approval.mjs";
import {privacyPublicLinkVersion} from "../lib/privacy-public-link.mjs";
import {assertStagedPolicyArtifact} from "../scripts/narrow-privacy-release.mjs";
const evidence=Object.fromEntries(["ownerExactNoticeApproval","hostingEvidence","actualConfigEvidence","leadOnlyApplicableLawReview","retentionReviewEvidence","externalBookingEvidence","grievanceContactEvidence","technicalRetentionCriteriaEvidence"].map(k=>[k,"synthetic fixture "+k]));
const fixture=()=>{const a={profile:"current-vercel-email-inquiry-voluntary-booking",canonicalHostProvider:"vercel",operator:"Satyam Kumar",retentionRule:"review-90d-delete-12mo-unused",addressRequired:false,effectiveDate:"2027-01-01",evidence};a.pageSha256=createHash("sha256").update(renderCurrentPrivacy({effectiveDate:a.effectiveDate,hostingProvider:a.canonicalHostProvider})).digest("hex");return a};
test("review notice true scope and default no published route or dangling link",()=>{
 assert.equal(currentPrivacyApproval,null);assert.equal(privacyPublicLinkVersion,null);assert.equal(currentPrivacyCandidate({}),null);
 assert.throws(()=>currentPrivacyCandidate({},null,"DR-LEADS-001"));
 const html=renderCurrentPrivacy({review:true,hostingProvider:"vercel"}).toString();for(const x of ["Satyam Kumar","Satzzxzxx","currently delivered by Vercel","Public online CRM intake","12 months after the last relevant contact","90 days","DR-GRIS-UNAPPROVED-POLICY-DRAFT","noindex,nofollow,noarchive"])assert.ok(html.includes(x),x);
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

test("Cloudflare-current notice is review-only until distinct canonical cutover and TLS evidence is approved",()=>{
 const a=fixture();a.canonicalHostProvider="cloudflare-pages";a.profile="current-cloudflare-pages-email-inquiry-voluntary-booking";
 a.pageSha256=createHash("sha256").update(renderCurrentPrivacy({effectiveDate:a.effectiveDate,hostingProvider:"cloudflare-pages"})).digest("hex");
 const html=renderCurrentPrivacy({review:true,hostingProvider:"cloudflare-pages"}).toString();assert.match(html,/currently delivered by Cloudflare Pages/);assert.match(html,/verify exact production configuration/);assert.doesNotMatch(html,/currently delivered by Vercel/);
 assert.throws(()=>currentPrivacyCandidate({},a,"DR-LEADS-001"));
 a.evidence={...a.evidence,canonicalCutoverEvidence:"synthetic canonical domain live verification",canonicalRoutesAndTlsEvidence:"synthetic route and certificate evidence"};
 const bytes=currentPrivacyCandidate({},a,"DR-LEADS-001").bytes.toString();assert.match(bytes,/Cloudflare Pages privacy policy/);
 assert.throws(()=>currentPrivacyCandidate({origin:"https://fixture.invalid"},a,"DR-LEADS-001"));
 assert.throws(()=>renderCurrentPrivacy({review:true,hostingProvider:"constructor"}));
});

test("Cloudflare-current Tawk notice admits only deliberate existing widget and exact verified settings",()=>{
 const a=fixture();a.canonicalHostProvider="cloudflare-pages";a.profile="current-cloudflare-pages-email-inquiry-voluntary-booking-user-initiated-tawk";a.tawkWidgetUrl="https://tawk.to/chat/6b35861fbd2efd431f4cac7a/1kb4h7rle?layout=modern";a.tawkHelpCenterUrl="https://digiriseindia.tawk.help/";a.tawkAutoLoad=false;a.tawkMarketing=false;a.chatRetentionCriteria="Synthetic fixture support purpose and retention criteria";a.chatEmailMode="off";a.chatAiAssisted=true;
 a.evidence={...a.evidence,...Object.fromEntries(["canonicalCutoverEvidence","canonicalRoutesAndTlsEvidence","tawkExactPropertyEvidence","tawkClickOnlyEvidence","tawkProviderPrivacyDpaReview","tawkRetentionWorkflowEvidence","tawkEmailAndTicketSettingsEvidence","tawkAiModeEvidence","tawkContactRightsEvidence"].map(k=>[k,"synthetic fixture "+k]))};
 a.pageSha256=createHash("sha256").update(renderCurrentPrivacy({effectiveDate:a.effectiveDate,hostingProvider:a.canonicalHostProvider,supportProfile:"tawk-user-initiated",chatRetentionCriteria:a.chatRetentionCriteria,chatEmailMode:a.chatEmailMode,chatAiAssisted:a.chatAiAssisted})).digest("hex");
 const approved=currentPrivacyCandidate({tawk:a.tawkWidgetUrl,helpCenter:a.tawkHelpCenterUrl},a,"DR-LEADS-001");const html=approved.bytes.toString();assert.match(html,/Voluntary chat, help and support tickets/);assert.match(html,/United States/);assert.match(html,/Tawk’s privacy notice/);assert.match(html,/digital assistant/);
 assert.ok(currentPrivacyCandidate({},a,"DR-LEADS-001"),"notice-only may precede support activation");
 for(const config of [{tawk:"https://tawk.to/chat/other/default"},{helpCenter:"https://other.tawk.help/"},{measurement:true},{origin:"https://fixture.invalid"},{tallyPartner:"fixture"}])assert.throws(()=>currentPrivacyCandidate(config,a,"DR-LEADS-001"));
 assert.throws(()=>currentPrivacyCandidate({}, {...a,tawkAutoLoad:true},"DR-LEADS-001"));
 assert.throws(()=>currentPrivacyCandidate({}, {...a,evidence:{...a.evidence,tawkEmailAndTicketSettingsEvidence:""}},"DR-LEADS-001"));
 const review=renderCurrentPrivacy({review:true,supportProfile:"tawk-user-initiated"}).toString();assert.match(review,/Support email behavior requires actual provider confirmation/);assert.match(review,/DR-GRIS-UNAPPROVED-POLICY-DRAFT/);
});
