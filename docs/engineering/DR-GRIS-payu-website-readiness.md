# DigiRise PayU website readiness — candidate only

Owner changed the selected payment provider to PayU on 31 December 2026. This public-source batch removes obsolete merchant acceptance claims without implying a new provider is active. It does not change catalog prices, the proposal-first intake flow, the current payment schedule, historical records, an existing payment account or a release gate.

## Verified website source

- The 20 tracked legacy commercial HTML pages had named gateway claims in merchant structured data and payment FAQs. The primary Nexto pricing and landing build is proposal-first. All legacy commercial assertions are replaced with payment availability confirmed in a written proposal, not a simulated payment. The independent editorial reference to a third-party gateway is not a claim that DigiRise accepts it.
- The commercial authority remains `apps/website/lib/pricing.json`: fixed-term or monthly managed arrangements billed monthly in advance by agreement; proposed one-time project schedule 50% advance, 30% milestone and 20% handover, subject to written agreement. The existing support knowledge repeats this; browsing, selecting or requesting a proposal never automatically charges the client.
- The draft privacy and commercial release gate is `docs/engineering/DR-GRIS-privacy-release-gate.md`. No public standalone terms, privacy, refund/cancellation or service-delivery policy route was found in the exact audited tree. No final entity, registered address, tax registration or refund terms were verified. Do not manufacture policies or present drafts as approved obligations.

## Payment-provider website checklist

The [PayU merchant-account activation guide](https://docs.payu.in/docs/complete-your-kyc) requires merchant activation/KYC and website-specific prerequisite pages. [PayU dashboard FAQ](https://docs.payu.in/docs/faqs-for-dashboard) separates test credentials from the live environment; test accounts can skip KYC, whereas website validation and onboarding matter for access to live credentials. [PayU profile guide](https://docs.payu.in/docs/update-profile-on-dashboard) states that website/app updates are verified by PayU; it does not prove that an existing merchant can add another website without disrupting the existing one.

| Required evidence or owner decision | Status |
|---|---|
| Existing merchant identity, approved domains, separate DigiRise configuration without changing FinCoPilot | Provider dashboard acceptance pending; do not overwrite account-level branding, domain, key or callback. |
| Public identity and official support/contact | Existing brand and contact email in source; confirm legal entity/account owner, registered address, applicable registration, support/grievance details. |
| Terms | Existing written-proposal workflow, scoped delivery, payment schedules and pricing authority verified; owner must approve actual legal terms, contracting party, jurisdiction, taxes, renewals/early exit, dispute process and effective date. |
| Refund and cancellation | No verified fixed rule or refund timeline; owner must determine actual cancellation, partial work, non-delivery, duplicate payment and refund handling. |
| Delivery | Written scope and milestone model verified; actual service-delivery timing, acceptance and escalation terms must be owner-approved. No invented shipping promise for a digital-services agency. |
| Privacy | Use current privacy gate; approve actual processors/data purposes, retention, access, correction/deletion/complaints, legal basis and effective date before public policy release. |
| Merchant approval and test acceptance | Domain/website status verified at PayU, isolated test keys via protected entry, a reachable test-only callback, signed response and independent Verify Payment reconciliation. No live payment acceptance until separately authorized and verified. |

The separate portal implementation remains responsible for trusted quotes, server-side request hashing and amount validation, authoritative verified payment evidence, refund handling, idempotency and cross-merchant/project separation. No payment form, key/salt, real payment or provider branding was added to the public website in this batch.
