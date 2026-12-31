# DR-GRIS-DOT-FINAL-001 Build 08 / C06–C07 — contact channels

Source-only candidate; default values intentionally absent. No paid account, trial, vendor setup, customer message, calendar event or recording was created. Do not set the following public build flags until the owner/provider property, exact business phone, available free capability, working hours, offline form, schedule ownership and actual privacy conditions have been independently verified. Shape validation is not proof of ownership.

| Public build input | Usage |
| --- | --- |
| NEXT_PUBLIC_DR_TAWK_VERIFIED=1 | Enables owner-verified Tawk Direct Chat Link only with valid URL |
| NEXT_PUBLIC_DR_TAWK_CHAT_URL | Copy the exact Direct Chat Link from the correct property's Chat Widget screen; accepts https://tawk.to/chat/<property-id>/<widget-id>, optional provider layout only |
| NEXT_PUBLIC_DR_WHATSAPP_VERIFIED=1 | Enables verified official WhatsApp Business number |
| NEXT_PUBLIC_DR_WHATSAPP_NUMBER | Full international E.164 digits without the leading +; public business number only, never private/contact-imported numbers |
| NEXT_PUBLIC_DR_CALENDLY_VERIFIED=1 | Enables owner-verified reusable consultation event URL |
| NEXT_PUBLIC_DR_CALENDLY_EVENT_URL | Copy exact public scheduling link https://calendly.com/<owner>/<event-type>; no tokens, PII query or invitee links |

- New contact options are added inside existing Nexto home contact and pricing final section. No replacement of the existing contact form, pricing, nav or workspace.
- Tawk Direct Chat Link is the provider's standalone version of the actual widget. It mounts in an isolated cross-origin sandboxed frame only after the visitor deliberately opens chat; no third-party vendor script runs in the main document containing project/contact fields. A direct Tawk browser-tab link and email remain visible, because standalone frame compatibility, storage and availability are provider conditions not yet verified. Parent policy permits only the exact `https://tawk.to` frame origin when explicitly configured; no wildcard script, connect or image exceptions. No provider prefetch. Closing unmounts the frame (it does not promise deletion of data the provider already received). Never use private surfaces for chat embeds.
- WhatsApp link opens the official number with only a fixed, public project/plan/catalog or service-stack prefill, never form text or any personal data. Clicking is intent only; user manually sends through WhatsApp. No Business API, paid automation or outbound message.
- Calendly hosted event page shows real provider availability if configured, with signed provider webhook/reconciliation separate. No synthetic dates, calendar inserts or booked message. A native `kind=consultation` request via existing canonical intake is enabled only when API+Turnstile are configured; it receives an accepted lead reference when durably recorded, not a meeting. Otherwise a clearly labeled email inquiry remains. No new signup.
- Measurement is consent gated: `dr_chat_intent` and `dr_consultation_intent` record page class only; existing central handler records `dr_whatsapp_click`. No phone number, provider ID, URL, message, appointment time or lead reference is sent, and no click becomes `meeting_booked` or `chat_started`. Actual server-confirmed bookings remain an acceptance gate.

Official operational references:
- [Tawk Direct Chat Link](https://help.tawk.to/article/direct-chat-link) — location in owner dashboard and provider offline-form behavior.
- [Tawk domain restrictions](https://help.tawk.to/article/restricting-your-widget-by-platform-domain-or-country) — restrict property to approved domains if appropriate; validate direct-link access separately.
- [WhatsApp Click to Chat](https://faq.whatsapp.com/5913398998672934) — public number format and manually initiated chat.
- [Calendly event-type scheduling links](https://calendly.com/help/how-to-share-your-scheduling-link) — copy the owner-controlled reusable event link after actual calendar settings and timezone have been verified.

Required live acceptance (not passed by source): real correct Tawk property/domain, verified operators and offline form, platform script/frame restrictions and accessibility, WhatsApp Business owner number/profile, Calendly 30-min approved event and connected Calendar availability, booking/cancel/reschedule into canonical CRM, timezone and idempotent signed webhook. Do not enable paid features or fabricate provider acceptance. Build and test default + synthetic configuration; browser provider traffic must be intercepted during synthetic QA.

### Optional Tally form links (default off)

The primary website enquiry stays first-party; these are separate purpose-specific links, not alternative lead capture or embedded scripts. Growth Partner Enquiry appears only in the Growth Partner Program support rail; Customer Feedback appears in the home, pricing and legacy lead-support rails. They open a separate window with `noopener noreferrer` and no referrer, without tracking or prefilled contact data. Existing Calendly availability links remain on home, pricing and leads; opening them is not a booking.

Each Tally form requires three coordinated public build settings. `NEXT_PUBLIC_DR_TALLY_PARTNER_URL` must be exactly `https://tally.so/r/8NGR05`; `NEXT_PUBLIC_DR_TALLY_FEEDBACK_URL` must be exactly `https://tally.so/r/Dq5ZlR`. Set the corresponding `NEXT_PUBLIC_DR_TALLY_{PARTNER,FEEDBACK}_VERIFIED=1` only after verifying DigiRise ownership and provider publication, and `NEXT_PUBLIC_DR_TALLY_{PARTNER,FEEDBACK}_APPROVED=1` only after reviewing the displayed privacy notice, form eligibility, field minimization, signed webhook mapping and controlled end-to-end processing for that purpose. These flags record operational approval, not evidence by themselves. No flag is enabled by default; a claimed verification with invalid or unapproved settings fails the export. The configured CI build uses intercepted browser fixtures, never a provider submission or live public activation. Both provider forms were draft at the implementation checkpoint. Do not enable these settings in production until the independent release gates pass.
