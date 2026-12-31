import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {acceptedCommercialCopy,commercialFollowupHref,commercialJourney} from "../lib/commercial-journey.mjs";
test("public commercial journey distinguishes proposal, agreed scope, payment and delivery",()=>{
 assert.equal(commercialJourney.length,4);
 assert.deepEqual(commercialJourney.map(step=>step.title),["Request a proposal","Agree the scope in writing","Payment instructions","Verification and delivery"]);
 assert.match(commercialJourney[0].description,/estimate/);
 assert.match(commercialJourney[2].description,/not confirmed/);
 assert.match(commercialJourney[3].description,/separately/);
 assert.match(acceptedCommercialCopy,/not a confirmed order or payment/);
});
test("follow-up is only a fixed-recipient draft with an accepted-shaped reference",()=>{
 const reference="DR-12345678-1234-1234-1234-123456789012";
 const url=new URL(commercialFollowupHref(reference));
 assert.equal(url.protocol,"mailto:");
 assert.equal(url.pathname,"digiriseindia@gmail.com");
 assert.deepEqual([...url.searchParams.keys()],["subject","body"]);
 assert.equal(url.searchParams.get("subject"),"DigiRise proposal follow-up");
 assert.equal(url.searchParams.get("body"),"Request reference: "+reference+"\nPlease confirm my proposal status and the next steps. I will confirm payment instructions separately before paying.");
 for(const invalid of [undefined,null,{},'','DR-short','DR-123456\n','DR-123456?bcc=other@example.invalid','DR-123456%0a','https://example.invalid/DR-123456','DR-'+"a".repeat(101)])assert.equal(commercialFollowupHref(invalid),null);
});
test("public journey has no payment endpoint, payment form or checkout enable switch",()=>{
 const section=readFileSync(new URL("../components/pricing/PaymentJourney.tsx",import.meta.url),"utf8");
 const copy=readFileSync(new URL("../lib/commercial-journey.mjs",import.meta.url),"utf8");
 assert.match(section,/No payment is collected on this page/);
 assert.doesNotMatch(section+copy,/<form|fetch\(|NEXT_PUBLIC_|location\.|https:\/\/|Payment accepted/i);
 const guest=readFileSync(new URL("../components/intake/GuestRequestForm.tsx",import.meta.url),"utf8");
 assert.match(guest,/commercial&&intake.reference\?commercialFollowupHref\(intake.reference\):null/);
 const home=readFileSync(new URL("../components/templates/nexto/sections/InquiryForm.tsx",import.meta.url),"utf8");
 assert.match(home,/intake.reference\?commercialFollowupHref\(intake.reference\):null/);
 assert.match(home,/not sent automatically/);
 for(const source of [guest,home]){assert.doesNotMatch(source,/href=\{followup\}/);assert.match(source,/onClick=\{\(\)=>\{window.location.assign\(followup\)\}\}/);}
});
