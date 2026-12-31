# DigiRise PayU website readiness — candidate only

Owner changed the selected payment provider to PayU on 31 December 2026. This public-source batch removes obsolete merchant acceptance claims without implying a new provider is active. It does not change catalog prices, the proposal-first intake flow, the current payment schedule, historical records, any payment account or a release gate through code.

## Verified website source

- The 20 tracked legacy commercial HTML pages had named gateway claims in merchant structured data and payment FAQs. The primary Nexto pricing and landing build is proposal-first. All legacy commercial assertions are replaced with payment availability confirmed in a written proposal, not a simulated payment. The independent editorial reference to a third-party gateway is not a claim that DigiRise accepts it.
- The commercial authority remains `apps/website/lib/pricing.json`: fixed-term or monthly managed arrangements billed monthly in advance by agreement; proposed one-time project schedule 50% advance, 30% milestone and 20% handover, subject to written agreement. The existing support knowledge repeats this; browsing, selecting or requesting a proposal never automatically charges the client.
- The draft privacy and commercial release gate is `docs/engineering/DR-GRIS-privacy-release-gate.md`. No public standalone terms, privacy, refund/cancellation or service-delivery policy route was found in the exact audited tree. No final entity, registered address, tax registration or refund terms were verified. Do not manufacture policies or present drafts as approved obligations.

## Actual PayU dashboard checkpoint — 31 December 2026

The owner authorized updating the website of an existing, separate DigiRise PayU merchant candidate. The canonical URL `https://www.digiriseindia.tech` was submitted, persisted after reload, and the provider displays the website as submitted for verification (pending). A separate sandbox merchant exists. The FinCoPilot merchant was not modified. No merchant IDs, key/salt, legal identity, account banking, KYC, payment or activation changes are disclosed or claimed here. Submission is not website approval, successful test payment, or production acceptance.

## Payment-provider website checklist

The [PayU merchant-account activation guide](https://docs.payu.in/docs/complete-your-kyc) requires merchant activation/KYC and website-specific prerequisite pages. [PayU dashboard FAQ](https://docs.payu.in/docs/faqs-for-dashboard) separates test credentials from the live environment; test accounts can skip KYC, whereas website validation and onboarding matter for access to live credentials. [PayU profile guide](https://docs.payu.in/docs/update-profile-on-dashboard) states that website/app updates are verified by PayU; it does not prove that an existing merchant can add another website without disrupting the existing one. PayU's [merchant terms](https://payu.in/tnc-new/) require visible merchant-site cancellation, refund, privacy and terms-of-use information, disclosures, service terms and payment terms; support must provide customer contact channels including email and telephone and dispute resolution procedures. The [refund guidance](https://docs.payu.in/docs/introduction-refunds) recommends publishing timelines and process for failed-payment refunds. Their [international-payment approval guidance](https://payu.in/blog/accept-international-payments-payu/) additionally describes refund method/timeline and shipping policy requirements for that product; international collection and physical shipment remain unverified and must not be claimed for DigiRise. Check the actual onboarding checklist and applicable agreement before approval.

| Required evidence or owner decision | Status |
|---|---|
| Existing merchant identity, approved domains, separate DigiRise configuration without changing FinCoPilot | Existing separate DigiRise merchant and sandbox observed; canonical website saved and submitted for provider verification; approval pending. Do not overwrite shared settings, FinCoPilot credentials, branding or callbacks. |
| Public identity and official support/contact | Existing brand and contact email in source; confirm legal entity/account owner, registered address, applicable registration, support email, phone and dispute/grievance procedures. |
| Terms | Existing written-proposal workflow, scoped delivery, payment schedules and pricing authority verified; owner must approve actual legal terms, contracting party, jurisdiction, taxes, renewals/early exit, dispute process and effective date. |
| Refund and cancellation | No verified fixed rule or refund timeline; owner must determine cancellation eligibility, partial work, non-delivery, duplicate/failed payments, refund method, processing timelines, status updates and escalation. |
| Delivery | Written scope and milestone model verified; actual service-delivery timing, acceptance and escalation terms must be owner-approved. No invented shipping promise for a digital-services agency. |
| Privacy | Use current privacy gate; approve actual processors/data purposes, retention, access, correction/deletion/complaints, legal basis and effective date before public policy release. |
| Merchant approval and test acceptance | Domain approval remains pending at PayU; independently verify approval, isolated test keys via protected entry, a reachable test-only callback, signed response and independent Verify Payment reconciliation. No live payment acceptance until separately authorized and verified. |

The separate portal implementation remains responsible for trusted quotes, server-side request hashing and amount validation, authoritative verified payment evidence, refund handling, idempotency and cross-merchant/project separation. No payment form, key/salt, real payment or provider branding was added to the public website in this batch.

## Public commercial funnel prepared (candidate)

The existing pricing page now discloses the four steps from inquiry through written scope, separately confirmed invoice/payment instructions, and verified payment/delivery. Accepted commercial inquiries on the homepage, plan and custom-service quote forms retain the authoritative request reference and offer a user-initiated follow-up **email draft** to the existing published support email. The draft contains only the accepted-shaped request reference and next-step request, no submitted customer fields or amount. It is opened only by the user’s explicit button click; the reference is not inserted into an anchor URL in the DOM or into analytics events. Unaccepted/error/default fallback states do not expose that follow-up. This reference is not authentication, a payable quote, an invoice, or payment proof. No public checkout form, live redirect, new endpoint, PayU script, provider logo, or public activation flag was added.

For the remaining controlled handoff after PayU's review:

1. Record the actual approved DigiRise account/domain and secure, segregated test/live credentials in the server-side environment, never in website build variables.
2. Confirm the existing authoritative portal quote/invoice/payment-grant configuration, approved exact callback origin, and separate staging Firebase/RTDB and credentials. Verify eligibility, trusted pricing, signed callback, Verify Payment, duplicates/refunds, retry/cancellation and settlement before live admission.
3. Keep public requests proposal-first. Only an authorized, accepted immutable quote may yield a payment instruction through the verified portal path. Use a real, authorized customer/guest flow; do not reinterpret request references as payment grants or expose transaction fields in analytics. No public payment action while the portal/provider is unverified.
4. Finalize the pending legal, privacy, cancellation/refund and delivery policy decisions above. Approve the actual release, confirm real-provider access, publish only after the independent test and activation gates pass.

This source pre-stage does not imply automatic activation, a provider approval, or an ability to collect online payment now.

The unpublished [customer policy owner-review pack](DR-GRIS-payu-policy-owner-review.md) consolidates the exact remaining legal/contact, commercial/refund, privacy and delivery decisions. The temporary website-stage guard rejects planned policy paths and draft markers; it cannot be bypassed by a build-time activation flag. No policy route is generated until completed content is explicitly verified and approved.
