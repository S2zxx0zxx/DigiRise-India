import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {tallyLinksForPath,TALLY_PARTNER_URL,TALLY_FEEDBACK_URL,isCanonicalSupportHost,PRIVACY_VERSION} from "../lib/narrow-public-support.mjs";
import {renderNarrowPrivacy} from "../scripts/narrow-support-privacy.mjs";
import {renderPublicLegalPack} from "../scripts/public-legal-render.mjs";
test("Tally exact distinct public paths, no generic inquiry or PII query",()=>{
 for(const p of ["/","/pricing","/pricing/"])assert.deepEqual(tallyLinksForPath(p),{kind:"feedback",url:TALLY_FEEDBACK_URL});
 for(const p of ["/growth-partner-program","/growth-partner-program/"])assert.deepEqual(tallyLinksForPath(p),{kind:"partner",url:TALLY_PARTNER_URL});
 for(const p of ["/leads/","/legal/","/admin/","/portal/","/growth-partner-program/?email=foo","/growth-partner-program/../admin","/blog/","/pricing?name=test"])assert.equal(tallyLinksForPath(p),null,p);
 assert.equal(TALLY_PARTNER_URL,"https://tally.so/r/8NGR05");assert.equal(TALLY_FEEDBACK_URL,"https://tally.so/r/Dq5ZlR");
 for(const link of [TALLY_PARTNER_URL,TALLY_FEEDBACK_URL]){const u=new URL(link);assert.equal(u.search,"");assert.equal(u.hash,"")}
 assert.ok(isCanonicalSupportHost(new URL("https://www.digiriseindia.tech/")));
 assert.equal(isCanonicalSupportHost(new URL("https://digirise-india.pages.dev/")),false);
});
test("Privacy explicitly discloses manual Tally retention, no transfer",()=>{
 const h=renderNarrowPrivacy();assert.equal(PRIVACY_VERSION,"DR-PRIVACY-005");
 for(const value of ["Voluntary Tally partner enquiries and feedback","Europe","India","manually review it every 90 days","Tally's free plan does not automatically delete submissions","No Tally webhook or automatic CRM transfer is activated","https://tally.so/help/privacy-policy"])assert.ok(h.includes(value),value);
 assert.doesNotMatch(h,/<iframe|<script|<form\b/);assert.match(h,/Optional secure inquiry and contact management/);assert.match(h,/does not activate CRM transfer from Tally/);
 const pack=renderPublicLegalPack();assert.match(pack.get("legal/cookies/index.html"),/Optional Tally feedback and partner forms open only when you choose/);
});
test("Tally links remain canonical, voluntary and external",async()=>{
 const footer=await readFile(new URL("../components/LegalFooterLinks.tsx",import.meta.url),"utf8");
 const legacy=await readFile(new URL("../../../public/js/dr-narrow-support.mjs",import.meta.url),"utf8");
 assert.match(footer,/isCanonicalSupportHost\(window.location\)/);assert.match(footer,/referrerPolicy="no-referrer"/);
 assert.match(legacy,/isCanonicalSupportHost\(window.location\)/);assert.match(legacy,/link.referrerPolicy="no-referrer"/);
 for(const source of [footer,legacy])assert.doesNotMatch(source,/fetch\(|createElement\(["']iframe|createElement\(["']script|prefill|preconnect/i);
});
