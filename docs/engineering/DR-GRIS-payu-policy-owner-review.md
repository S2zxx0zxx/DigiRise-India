# DigiRise customer policy pack — owner review only

**DR-GRIS-UNAPPROVED-POLICY-DRAFT — not public policy, not effective terms, not legal advice.** This pack is outside `public/` and the static website release. The registered business identity, policy decisions and applicable legal requirements are not yet verified. The current website remains proposal-first; this draft does not enable PayU or accept a customer order. Do not publish this document, its incomplete drafts or placeholder policy routes.

## One-time owner input and approval sheet

Complete each mandatory row using the **DigiRise** merchant and business records, not the separate FinCoPilot account. Supply only public-facing identity/contact data necessary for policy publication; never put PAN, Aadhaar, login details, merchant keys or financial records in GitHub.

| Owner input | Exact decision needed | Status |
|---|---|---|
| Contracting business | Exact legal business name matching PayU, legal entity type, public business/registered address and applicable business/tax registration disclosure, if required. | Owner confirmed Satyam Kumar, individual business DigiRise India (31 Dec 2026), founder handle Satzzxzxx. Registrations and public address still unverified. |
| Support and grievances | Confirm existing `digiriseindia@gmail.com` as public support email; supply approved public customer-support telephone and grievance/escalation contact, availability and response process. Do not use a login-only phone number. | Pending owner approval; email verified in website source |
| Terms and delivery | Approve contracting party, effective date, service acceptance/delivery milestones, dependencies, renewal/early exit, tax/external expense treatment, signed-change process, disputes and applicable jurisdiction after qualified review. | Pending owner approval |
| Cancellation and refunds | Decide when a customer may cancel, before/after work begins, partial/undelivered services, recurring/milestone prepayments, amount calculation, duplicate/failed payments, approved refund method, processing and customer update timelines, escalation, and compliance with applicable mandatory consumer rights. | Owner approved no charge before written scope approval; deduct completed work and previously agreed unrecoverable external costs on cancellation; refund eligible balance via original payment channel, preserving statutory rights. Pending concrete owner decisions and provider verification for exact timelines, calculation evidence and procedure. |
| Privacy | Identify actual enabled processors and purposes, contact/rights/grievance process, legal grounds and consent, retention/deletion/backup schedule and legally required record holds, cross-border handling and effective date, after applicable-law review. | Pending actual configuration and owner approval |
| Final versions | Owner/counsel approve the completed version covering all rows; record the reviewed source, evidence, date and exact PayU merchant website requirement. | No approved version |

## Owner-review draft sections

These paragraphs reuse only verified DigiRise source content. Unresolved substantive sections are explicit blockers, not proposed contractual promises. A later final public version must replace these review notes with complete, approved terms.

### A. Site terms and service/payment terms

**Source-backed language proposed for review:** The DigiRise India website describes digital marketing, creative, technology and automation services. Selecting a plan or preparing an inquiry is not a confirmed order or payment. Final deliverables, price, applicable taxes, external expenses, payment timing and responsibilities are confirmed in a written proposal. Public plan figures and starting service rates are not a payable invoice. Managed engagements are billed monthly in advance under the agreed engagement; longer-term savings are linked to a corresponding commitment. For separately scoped one-time projects, the published proposed schedule is 50% advance, 30% milestone and 20% handover **by agreement**. Additional scope requires a written change order. Existing signed agreements remain unchanged. DigiRise does not promise guaranteed revenue, rankings, leads or ROAS.

**Completion blocker:** Insert the verified contracting entity, public contact and required disclosures, approved acceptance/renewal/termination/tax/dispute provisions and effective date from the owner input sheet. Do not treat the proposed milestone schedule as universal or automatic.

### B. Cancellation and refunds

**Source-backed context for review:** Service scope, milestones, costs and agreements are confirmed in writing. A proposal request is not a payment; a pending or uncertain payment must not trigger a second charge. The payment candidate records verified evidence and review state without automatically releasing orders or initiating refunds. Customers can contact the published DigiRise email with their inquiry/payment reference; they should not share card details, OTPs, UPI PINs or credentials.

**Owner-approved baseline:** No charge before written scope approval. On cancellation, deduct completed work and previously agreed unrecoverable external costs and refund the eligible balance through the original payment channel, preserving statutory customer rights. **Completion blocker:** Confirm concrete cancellation/partial/non-delivery/recurring treatment, documented calculation and evidence, exact timeframes, failed/duplicate-payment verification and escalation. Ensure the final policy reflects actual payment-provider obligations and applicable consumer law; do not assert a blanket non-refundable rule, fixed timeline or public PayU capability without approval/evidence.

### C. Privacy and data use

**Source-backed context for review:** The existing inquiry interface uses submitted contact and project details to review/respond to an inquiry. An email fallback opens a local draft rather than submitting a request automatically, and an accepted-reference follow-up is an explicit email draft. Marketing updates are separately optional. Candidate measurement is consent-gated and designed to exclude private/payment data. The public checkout candidate does not collect card details, OTPs or payment credentials. The full conditional processing inventory is already in [DR-GRIS-privacy-release-gate.md](DR-GRIS-privacy-release-gate.md).

**Completion blocker:** Replace candidate descriptions with the actual configured processors, purpose/recipient/retention/transfer and safeguards, individual rights and grievance procedure, effective date, and scope under the applicable in-force law. Do not list inactive services as active or make unsupported deletion/retention claims.

### D. Digital-service delivery and customer support

**Source-backed context for review:** DigiRise reviews written requirements, agrees scope/dependencies/timing and responsibilities, implements the agreed work, reviews deliverables against requirements, and confirms handoff and next steps. Published support email: `digiriseindia@gmail.com`. Deliverables and support response targets are scoped to the approved engagement. No automatic order, hidden payment or guarantee of outcome is implied.

**Completion blocker:** Approve exact service-delivery windows or how each proposal determines them, delays/dependencies, acceptance, non-delivery and dispute process; confirm public support phone and escalation procedure. Do not invent physical shipping timelines for digital services.

## Release procedure

1. Complete and verify the owner input sheet; review against actual PayU dashboard requirements and current applicable law with qualified support. PayU account/domain approval is separate from this policy review.
2. Produce complete final customer-facing policies, reviewed against existing signed commercial agreements and actual enabled processors. Record approval for the exact content/version. Only then replace the temporary pending-policy build guard with an independently reviewed publication rule. Do not circumvent it using an environment variable.
3. Add visible working footer/checkout links to approved policies, website terms and public legal/contact identity; include them consistently in the payment handoff and test all routes, mobile layouts, policy version/effective date and stale-draft absence. Do not emit placeholder policy pages.
4. Keep online payment activation separate: secure keys, approved callback, isolated test, genuine provider reconciliation, refund/recovery and actual admission gates before taking customer funds.

Primary sources for this review: [PayU merchant terms](https://payu.in/tnc-new/) (merchant website disclosures, cancellation/refund and customer support obligations), [PayU merchant activation](https://docs.payu.in/docs/complete-your-kyc), [PayU refund guidance](https://docs.payu.in/docs/introduction-refunds). These do not authorize copying provider terms as DigiRise customer terms. Recheck the applicable agreement before release.
