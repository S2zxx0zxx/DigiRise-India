# DR-GRIS-DOT-FINAL-001 | coordinated execution ledger

## Original contract
30-page owner contract, rev 1.0, 31 December 2026 IST; SHA256 d4b2e6547a0f92e3bfd5ebba2b8c9f19285acb71799deb5c67f363a9b5f. Complete text reviewed before source mutation. This ledger is not release acceptance. No production data, secrets, provider account IDs, or private document URLs are copied here.

## CP001: recover (31 Dec 2026)
- Public MAIN a9830de7721ff41b4b01e33295c1975b9d234f12, PR #19 branch feat/dgris-consent-tracking-001 exact original HEAD 5867c150921a9945cca95f161f358246d3fc70ec.
- Portal MAIN 9af9defdcfbaf38386bb5dfa88241abaee7ca780, existing PR #3 branch feat/dr-os-v3-finco-workspace advanced to bf581da337a4468cfaa491d88eb4375d1eafc97b. Reuse this newer candidate; no second portal.
- Actual hosting owner projects and deployed MAINs verified via connected account; both Vercel Hobby, commercial eligibility fails the release condition until compliant hosting is independently configured. Cloudflare Pages project exists on its preview hostname, not verified canonical domain. Cloudflare billing scope denied and canonical DNS ownership unverified; no DNS mutation, no purchase.
- Browser/CI/provider acceptance remain separate from source correctness. The real cross-role, test-payment, and provider-flow gates are not marked PASS on local simulations.
- Build coordination: existing public PR #19 contains consent/event bridge; extend in place. Existing portal #3 owns authoritative finance/identity. Gateway is a new minimal intake component only because active static website has no proven lead backend.
- A private workbook was provisioned in the connected business Google account with 17 logical tabs, headers/protections, and no customer records. Link/ID retained privately; CRM/sync not yet verified.

## Dependency graph
Build 01–02 recovery and route inventory → Build 03 consent & search + Build 04–05 gateway/canonical lead and projection → Build 06–08 native guest intake, communications and meetings → Build 09 authoritative payment verification. Build 10–11 portal authorization must precede financial activation. Build 12–13 reporting/reliability and Build 14 integrated acceptance/rollback follow verified dependencies. No duplicate dashboards, no forced pushes, no production PII in test fixtures. Keep production disabled until credentials and isolation are proven.

## Build and retained scope
| Build | Scope | State |
| --- | --- | --- |
| 01–02 | Recovery, inventory, account/hosting | IN PROGRESS; hosting commercial gate BLOCKED |
| 03 | Analytics, consent, search | IN PROGRESS, actual GTM/GA4/Clarity setup not verified |
| 04–05 | Intake, durable store, CRM/Sheets | IN PROGRESS; workbook exists, provider sync pending |
| 06 | Customer C01–C05, C08 estimate/checkout | IN PROGRESS |
| 07 | AUTO-01–10, communication and outbox | IN PROGRESS |
| 08 | C06–07 chat, consultation and social | IN PROGRESS; booking/chat/phone verification pending |
| 09 | Server payment, quote/ledger integrity | IN PROGRESS (portal candidate) |
| 10–11 | Founder/Partner, C09–10 scoped projects/docs | IN PROGRESS; no live auth/rules migration |
| 12–13 | Reports; failures, privacy, security | IN PROGRESS |
| 14 | Exact integrated release, rollback and acceptance | BLOCKED by unverified mandatory gates |

LP-01–LP-12, C01–C10, AUTO-01–AUTO-10 remain mandatory; no scope exclusions approved. No additional investment, no real charge/refund/payout, no commercial deployment on a non-entitled plan. Check current provider official docs and account before activation.

## Acceptance rows
Each row is a release requirement; non-PASS is not approval to merge. Local evidence may support progress but does not replace actual provider/owner/runtime acceptance.

| ID | Gate | Status |
| --- | --- | --- |
| TEST-A01 | UI preserved | IN PROGRESS / not release accepted |
| TEST-A02 | mobile and desktop | IN PROGRESS / not release accepted |
| TEST-A03 | all retained measurement events | IN PROGRESS / not release accepted |
| TEST-A04 | no duplicate measurement events | IN PROGRESS / not release accepted |
| TEST-A05 | consent honored | IN PROGRESS / not release accepted |
| TEST-A06 | sensitive data excluded | IN PROGRESS / not release accepted |
| TEST-A07 | service finder | IN PROGRESS / not release accepted |
| TEST-A08 | pricing correctness | IN PROGRESS / not release accepted |
| TEST-A09 | cart persistence | IN PROGRESS / not release accepted |
| TEST-A10 | real forms | IN PROGRESS / not release accepted |
| TEST-A11 | chat and WhatsApp | IN PROGRESS / not release accepted |
| TEST-A12 | meeting create/cancel/reschedule | IN PROGRESS / not release accepted |
| TEST-A13 | durable lead | IN PROGRESS / not release accepted |
| TEST-A14 | CRM sync | IN PROGRESS / not release accepted |
| TEST-A15 | duplicate protection | IN PROGRESS / not release accepted |
| TEST-A16 | founder notification | IN PROGRESS / not release accepted |
| TEST-A17 | customer acknowledgment | IN PROGRESS / not release accepted |
| TEST-A18 | follow-up stop | IN PROGRESS / not release accepted |
| TEST-A19 | server-side price | IN PROGRESS / not release accepted |
| TEST-A20 | verified test payment | IN PROGRESS / not release accepted |
| TEST-A21 | payment failure/cancel | IN PROGRESS / not release accepted |
| TEST-A22 | duplicate webhook | IN PROGRESS / not release accepted |
| TEST-A23 | guest access isolation | IN PROGRESS / not release accepted |
| TEST-A24 | secure invoices/documents | IN PROGRESS / not release accepted |
| TEST-A25 | spam rejected | IN PROGRESS / not release accepted |
| TEST-A26 | secrets protected | IN PROGRESS / not release accepted |
| TEST-A27 | failure recovery | IN PROGRESS / not release accepted |
| TEST-A28 | free-tier quotas | IN PROGRESS / not release accepted |
| TEST-A29 | founder report accurate | IN PROGRESS / not release accepted |
| TEST-A30 | deploy/rollback verified | IN PROGRESS / not release accepted |
| TEST-E01 | complete route/action audit | IN PROGRESS / not release accepted |
| TEST-E02 | reproducible build | IN PROGRESS / not release accepted |
| TEST-E03 | dependency/vulnerability review | IN PROGRESS / not release accepted |
| TEST-E04 | PWA/SEO/redirect compatibility | IN PROGRESS / not release accepted |
| TEST-E05 | unauthenticated deny | IN PROGRESS / not release accepted |
| TEST-E06 | cross-partner deny | IN PROGRESS / not release accepted |
| TEST-E07 | founder allowed | IN PROGRESS / not release accepted |
| TEST-E08 | revoked identity deny | IN PROGRESS / not release accepted |
| TEST-E09 | unauthorized financial mutation deny | IN PROGRESS / not release accepted |
| TEST-E10 | historical data preserved | IN PROGRESS / not release accepted |
| TEST-E11 | catalog and tenure arithmetic | IN PROGRESS / not release accepted |
| TEST-E12 | amount/currency mismatch | IN PROGRESS / not release accepted |
| TEST-E13 | invalid signature | IN PROGRESS / not release accepted |
| TEST-E14 | out-of-order/refund/settlement reconciliation | IN PROGRESS / not release accepted |
| TEST-E15 | retry/queue/quota behavior | IN PROGRESS / not release accepted |
| TEST-E16 | backup restore | IN PROGRESS / not release accepted |
| TEST-E17 | no private cache | IN PROGRESS / not release accepted |
| TEST-E18 | consent withdrawal with storage failure | IN PROGRESS / not release accepted |
| TEST-E19 | no PII or private token in analytics | IN PROGRESS / not release accepted |
| TEST-E20 | platform entitlement/ownership | IN PROGRESS / not release accepted |
| TEST-E21 | no unapproved cost | IN PROGRESS / not release accepted |
| TEST-E22 | real provider configuration | IN PROGRESS / not release accepted |
| TEST-E23 | deployment health canonical domain | IN PROGRESS / not release accepted |
| TEST-E24 | final GitHub release proof | IN PROGRESS / not release accepted |

## Platform matrix (account/setup status subject to verification)
GA4: not verified; GTM: not verified; Clarity: not verified; Search Console: connected surface available but target property not selected; HubSpot: not verified; Tally: not verified; Google Sheets: private 17-tab workbook created; Apps Script: not verified; Brevo: not verified; Calendly: not verified; Calendar: business owner account verified, UTC currently; Looker Studio: not verified; WhatsApp Business: number/profile not verified; Cloudflare Turnstile: entitlement/widget not verified; Razorpay: actual merchant/test integration and entitlement require confirmation; Metricool: connected brand Instagram/YouTube; Tawk.to: not verified; Drive: business owner account and private workbook verified; Docs: approved templates pending; Workers: owner account accessible, no project-specific deployed gateway confirmed, billing permission denied. This list is mutable; only observed facts recorded.

## Final release hold
Both PRs stay draft until all 54 gates pass or owner specifically approves justified scope exclusions. No live provider secret/account config or payment records in repository. Recheck both MAIN/head SHAs before each authorized fast-forward. Preserve history, plan version, commissions and all signed agreements.

## CP002: coordinated public candidate, 31 Dec 2026 IST
- Integrated local independent source changes: consent 35d5891 (runtime, 37 configured eligible HTML files, cross-tab and fail-closed storage), intake bcae296/70f811f/8274261/b1a1f7e/1233498 (configured native forms and email fallback), gateway be469ac (D1 lead, consent, contact, audit, durable outbox with real local Miniflare/D1 runtime), root route/privacy PWA changes and CI.
- Exact combined public candidate default build/TypeScript/npm test: 36/36 passing; 40 HTML artifacts, 1,352 static control occurrences, 0 broken internal href/fragment targets. Synthetic configured build (fake GTM and site key, reserved invalid origin): 36/36 passing, 37 eligible HTML files, 40 HTML artifacts, 1,356 control occurrences, 0 broken internal href/fragment targets. Static occurrence count is NOT button-by-button verified execution.
- Gateway independent exact fixture: 15/15 Node24 real SQLite transaction tests, 1/1 local workerd/D1 runtime fixture with mocked Turnstile outbound. Production package audit 0 vulnerabilities. No real provider acknowledgments.
- Portal #3 remote checkpoint 1b8fbb5f0e3d8c8650ded65db9ed8e22db903a0e, tree matched exact local agent candidate b36300e7fb24590ef828d6caf1bb33e0d045280a; 48/48 local Node tests, static contract, npm audit 0 vulnerabilities. Refund/chargeback/commission reconciliation remains staged only. No deployed Firebase rules or production money.
- Independent browser tests authored; actual local Chromium binary missing and official CDN denied; browser/emulator acceptance not passed. CI candidate includes new synthetic harnesses and gateway job. Do not declare mandatory acceptance from static or mock results.
- Business account: private 17-tab workbook and three owner-only quote/invoice/receipt draft templates created and read back, no individual client data. Actual integrations disabled until verified authorization. Razorpay connector returned Authentication failed, cloud console required login. Other provider console login and uninstalled connectors remain potential owner steps. Cloudflare project is an existing candidate alternative, no cutover.
- Remaining: real provider configuration/entitlements, secure canonical cross-repo integration, actual staging lead + CRM/Sheets/notifications, Calendly booked/cancelled/rescheduled, real test payment and merchant eligibility, emulator and migrated identities, device browser and real tracking, production migration/rollback and hosting. No mandatory gate marked PASS solely from source tests. No production deployment, paid service, real financial operation or MAIN merge.

## CP003: provider adapters and hosted browser findings
- Public CP002 remote HEAD ffff549b75a8d345905c52278ced06227bccb46b: hosted gateway and static workflows PASS (52844002577, 52844002442). Nexto workflow 52844002392 FAIL in both browser jobs after npm build/typecheck/test passed. Exact logs showed configured form alert disappeared when reset security callback cleared error; root retained error until explicit next interaction. Default security harness targeted the visually hidden customized native select; now clicks actual rail button. These fixes require new hosted rerun; no false green.
- Portal CP002 remote HEAD 2829bd4b5ade0021179f36fee672dd520eb02e69, hosted run 52844109134 both emulator and verify jobs PASS including responsive browser and guest fixture. Local combined suite 61/61; isolated HTTPS guest/PDF/status/denial smoke passed. Production identity/provider/money and cutover remain unverified.
- Public source: shared ROI validates exact inputs, no silently clamped values or profits without actual cost. Budget estimates explicitly illustrative rather than unverified market data; tool script policies hash inline blocks, reject inline handlers, no automatic third-party QR request. Cloudflare Pages candidate headers present but not yet observed live. Source-only checks do not establish full security acceptance.
- Configured synthetic public CP003 build/TS/40 tests PASS; staged 40 HTML files, 1,357 control occurrences, zero broken internal hrefs/fragments. Gateway provider adapter independent checkpoint e8a396c: 24 unit/SQLite/mock tests and 1 workerd fixture PASS; private signed Sheets receiver 9/9 mock tests. No actual provider egress or paid actions. Hosted rerun pending when checkpoint pushed.
- Real account blockers: business Google Workspace browser login missing (personal console has unrelated GA4/GTM/GSC); HubSpot/Tally/Calendly plugins not installed/authorized; Brevo, Clarity, Tawk and Razorpay consoles request login, Razorpay connector authentication failed; WhatsApp device link required; Cloudflare commercial hosting/billing/domain scope remains unverified. Private workbook/templates already provisioned, no public sharing. No secrets/IDs in this ledger.

## CP004 intermediate evidence
CP003 remote HEAD 28794087b64139cc108ea005383a66dfb14bb844. Hosted gateway and static jobs passed. Configured intake browser harness succeeded at all five widths (360/390/768/1024/1440; four synthetic requests per viewport) on run 52844752667. Measurement reached the second scenario and failed because Playwright wait_for_function's string evaluation violates strict CSP, not because the observed provider mock returned failure. Replace test polling with direct callable evaluation; never weaken CSP. Default browser outcome pending at checkpoint. Gateway third migration from ee2aea9 adds fifth signed portal projection destination and preserves all populated prior outbox rows, 28 local tests plus actual local workerd fixture. Actual provider and production acceptance still open.

## CP005: verified local source + hosted portal continuation
- Public CP004 remote a22c79b2da4a37d2d8771249f084493ec8b18aef. Gateway/static hosted success; default browser reproduced real legacy Workbench bug: selecting a rail tool hid its parent hero and the entire command input. Source now moves the existing command card into the active workspace (existing fixed-bar layout) and restores it on return, without a new dashboard. Rerun exact browser; previous failure retained.
- Portal CP003 remote 3b4f65943202e4a5015d61713ea1c1c04b4419ad, hosted 52845265266 PASS on verify/browser and Firebase emulator. Local 69/69 unit tests and signed sender/receiver synthetic interop: six requests for three distinct leads (project, plan, all 60 service selections), one contact, explicit partner assignment. Production account and actual provider acknowledgments still open.
- Gateway signed Calendly and supplemental Tally source a0cecf3: four additive migrations, 38/38 local Node/SQLite and 1/1 workerd D1 fixture. Timestamp/HMAC/event scope, dedupe, cancel/reschedule ordering; authorized form-ID mapping, shared canonical lead/outbox, disabled default. Real account/test booking and form remain external prerequisites.
- Default public combined candidate build/typecheck/40 unit tests PASS, static 40 HTML and 1,353 control occurrences, no broken internal targets. Separate data-flow/owner privacy release gate documented at docs/engineering/DR-GRIS-privacy-release-gate.md. No legal compliance claim, owner terms/retention or provider activation.

## CP006: communication and reporting candidates
- Public CP005 remote 73dceb2189056aee41b9597d46a3b8901788e23a. Hosted configured interface job 163590195219 in 52845659915 PASS: five viewport intake flows, two-tab consent, denied optional traffic before choice, one page view each, form-start dedupe, storage-write failure withdrawal and exclusion of sensitive URLs/private replay. Provider mock only. Default browser/Lighthouse still running at snapshot; no assertion of pass before completion.
- Contact channel source fffee309: exact owner-verified flags required, default disabled; Tawk isolated frame only following deliberate visitor action, direct link and email fallback; WhatsApp uses only fixed nonpersonal context and confirmed business number, no sends; Calendly external verified booking route and canonical consultation inquiry fallback, no booking claims from clicks. Consent event intent only. Configured combined build/TS/47 tests PASS after matching test environment to build; static 40 HTML, 1,375 control occurrences, zero unique broken internal targets. Real channels still blocked.
- Source-only Apps Script reporting: exact workbook headers and selected non-contact fields, IST closed-day aggregate with missing/stale/invalid/unreconciled states and separate currencies; prior report preserved if provider error, optional explicit owner trigger disabled by default, no real sends or deployed schedule. Projection/report tests 24/24 PASS. Actual provider report and reconciliation need valid canonical projection records, Google business account script and operator review.

## CP007: observed hosted results, accessibility and opt-in stop safety
- Public CP006 remote 09a750e2c35ecbec4b22fbc6055fcea2a2f9ae4f hosted 52845955965: both Nexto jobs PASS; five viewport synthetic communication and intake runs, cross-tab analytics withdrawal/PII guards and default public browser checks including Workbench and share. Gateway/static workflows success. Lab Lighthouse (host dependent, synthetic): home mobile/desktop performance 100/100; pricing 98/100; pricing desktop accessibility 97 with label mismatch and Max contrast. Artifact evidence identified exact cart labels and Max button; adjusted names to include visible action and explicit dark background/white text, preserving button behavior. New exact run required to confirm.
- Portal checkout CP004 e0b73a904fa757b08217af00207d844fdad5e213 hosted initial fixture failed string-eval due strict CSP while emulator passed; test polling repaired without weakening security. CP005 remote 90af1bdb9b226451d81b45b281bcbf25bc34e3d8, run 52846485307 both verify and emulator PASS. 78 local unit tests; actual hosted 390px/1440px isolated HTTPS test checkout fixture (official SDK URL intercepted, scoped amount, failure/callback remains pending, synthetic verified capture, logout/replay defense). No real merchant or live payment evidence.
- Follow-up candidate ed6976b: additive migration 0005 on prior four, known opted-in recent contact only, one +24h/+3d/+7d sequence and acknowledgment prerequisites, monotone stop/suppression, authenticated stop relay and provider callback verification. 50/50 local unit/SQLite/mock tests and 1/1 actual local workerd D1 fixture. Scheduler plans/expires only; automated follow-up egress deliberately disabled until actual sender, allowed template, verified stop/reply feed and account entitlements. No anonymous marketing.
- HubSpot connector now authenticates the user's DigiRise organization (new account, existing sole default deal pipeline, zero deals), CONTACT/DEAL read/write schema available; exact reshape approval requested. Account currency/timezone differ from India baseline, no changes made. Actual gateway private-app binding and verified unique lead property remain required. Tally connector now accessible, but returns zero workspaces; owner created-workspace prerequisite requested. No contacts, records, forms, messages or payment written to either provider yet.

## CP008: final source safety slice, current actual provider setup
- Public CP007 remote 39e63560cdfd0405fca3be0141cbcad877912bb3: all 3 hosted workflows passed (52846950665 Nexto both jobs, 52846950767 static, 52846950652 gateway). Default and configured browser incl synthetic contact/consent/intake passed. Lab Lighthouse home mobile 99/desktop 100; pricing mobile 98/desktop 100 performance. Label mismatch resolved, pricing desktop contrast still flagged Max on pale-gold header; change dark text/pale-gold action based on measured contrast; exact rerun needed.
- Gateway privacy review source 2199954: additive 0006 request ledger, domain-separated owner HMAC and opaque evidence, manual target acknowledgment/hold/monotone suppression, no automated destructive erasure and no invented retention. 51/51 local Node synthetic plus 1/1 real workerd D1 all-six migration fixture. Actual legal/review/identity/provider erasure and rights completion remain open.
- Portal CP006 remote e0e13f71f9d59ba42c9ab76056d400782d1e1d08: recent-MFA owner-approved canonical quote review, byte-exact catalog/tenure pin, immutable scope/terms digest binding actual approved quote to checkout, no automatic charge or guessed commission rules, direct vs approved partner mapping. Combined 87/87 local tests; hosted browser/emulator pending.
- Calendly actual owner-approved account updated in place: existing no-booking 30-minute event, active/free, verified Google Meet connection, 4-hour minimum notice, 15-minute after buffer, visitor-local time, existing host schedule preserved. Read-back and available-slot query passed. No real booking or provider webhook test yet; actual public link held privately until authorized staging configuration.
- HubSpot actual new DigiRise account reachable, zero deals. User explicitly approved single pipeline stages plus provisional forecast weights/new stage defaults, but connector safety review rejected updates due missing valid pipeline-level metadata/style; no mutation occurred, do not bypass or fabricate values. Need exact preserved configuration/valid supported setup. Tally account reachable, no workspace yet. GSC exact canonical www URL-prefix property created in verified business Google profile, not verified; no DNS/live source change. Existing GA4 property shown is unrelated FinCoPilot; preserved untouched. GTM/Apps Script empty in correct business profile; Looker requires account authorization. No paid activation or commercial production change.

## CP009: dual supplemental form routing and actual owner-controlled setup
- Public CP008 remote e86898ab64b7d89937f4b8a371afd84160dcaf1a all 3 hosted workflows green (52847987241 Nexto, 52847987186 gateway, 52847987246 static). Lighthouse all 100 accessibility/best-practices/SEO, no binary audit failures on four sampled home/pricing mobile/desktop runs. Performance varied (home mobile 78, home desktop 100, pricing mobile 96, pricing desktop 98). Home mobile TBT 922.5ms vs prior 67.5ms; boot/runtime/layout and unattributed work varied substantially across hosted runs with no homepage source changes. Not field metrics, no blanket speed/no-regression claim; perform repeated controlled staging measurements before production gate.
- Portal CP006 e0e13f71f9d59ba42c9ab76056d400782d1e1d08 exact hosted run 52847902281 both emulator and browser verify PASS, including new quote approval path. 87/87 local tests; actual provider/legal/authorized production data acceptance remains open.
- Owner approved reuse of actual Calendly account: 30-min free consultation, Google Meet, four-hour notice, 15-minute after buffer, existing owner working hours and visitor-local time preserved. Actual slot availability observed; no controlled booking/cancel or live signed callback yet, no fake booking.
- Tally workspace now exists; two owner-only draft forms created and verified, partner enquiry and customer feedback, zero submissions. Required name/email/message and one affirmative privacy checkbox, name/message bounds, no marketing opt-in. No published forms or webhook activation until isolated gateway and provider signing evidence. New dual mapping source 2d91fbb with independent form keys, signature, consent and quotas; 52/52 Node and 1/1 workerd D1 fixture. Actual form identifiers and secrets remain private.
- HubSpot approval received for exact stage and forecast settings, but connector safety review rejected required null pipeline styling/metadata; no approved mutation succeeded. Need exact preserved settings; no indirect workaround. Owner confirmed intended Chrome profile account access; Firebase profile separately identified. Correct account Google property setup and Apps Script remain unfinished; GSC property created but unverified. Continue only when PC idle/actual correct project and authorized access. No forced merge, no spend, no DNS/live runtime switch.

## CP010: actual isolated provider configuration and D1 acceptance slice
- Public CP009 source SHA 41c86251264190ee216436f334ed98b07f6f26bb: hosted gateway/static/Nexto workflows 52848510621, 52848510681, 52848510719 all successful (both Nexto jobs). The existing Cloudflare Pages project has preview deployments disabled; CP009 preview metadata is skipped/idle, not a deployed candidate. Its old MAIN deployment remains unchanged. Preview Access is not configured, and the canonical DigiRise India domain is not attached to that Pages project; resolve private staging and domain control before publication.
- Operator browser verified the intended Cloudflare Workers Free account and D1 free limits (100,000 requests/day, 10 ms CPU/request; 5 GB account storage, 5 million rows read/day and 100,000 rows written/day). Created exactly one empty isolated staging D1 with no production or Worker binding. Applied the six exact CP009 migration files in order as atomic D1 batches using the standard Wrangler migration bookkeeping schema and verified the ledger 6/6, all 16 business tables empty, no foreign-key violations. Actual staging synthetic atomic admission produced five pending destinations, one explicit non-marketing consent record and one accepted audit, no follow-up enrollment. Only the exact synthetic rows were removed in the same batch; final counts all zero. Duplicate request-key rejection rolled back the whole actual staging batch; contact/lead/outbox/audit/consent counts remained zero. No real contact or provider send, no backup/restore or live endpoint claim. Provider secret, binding ID and account identifiers stay outside source; Worker and provider egress remain disabled.
- Owner authorized private cross-account editor access for the existing restricted reporting workbook. Apps Script project contains exact projection/reporting source and verified workbook binding, no secrets, OAuth execution, deployment or trigger enabled. Brevo free shared workspace now has a separate DigiRise folder and empty marketing opt-in list; no email or customer data added.
- Actual Tawk DigiRise property/canonical URL and widget verified; two default unsolicited chat triggers disabled and read back; no website install, live messages, or provider privacy verification. Actual GTM DigiRise web container verified with no data, changes or published tags. GA4 account/property creation observed; canonical stream and enhanced-measurement decision remain outstanding; Clarity legal acceptance remains pending. Provider operational identifiers withheld from repository; consent-gated staging activation and signed end-to-end tests are still mandatory.
- Live production and the 54-gate acceptance remain open. Do not treat this staging schema/provider setup or the documentation-only checkpoint as production readiness or merge authorization.

## CP011: owner-approved public preview boundary and measurement draft integrity
- Owner confirmed canonical `digiriseindia.tech` (www canonical remains unchanged) and explicitly requested public preview. The unrelated `digirise.tech` zone is not the canonical domain; no DNS or production change. Cloudflare Pages source is now preview-custom, only this PR branch, with external provider build flags disabled for a public static preview. Existing production build settings, canonical deployment, MAIN and all other branches unchanged. No deployed-preview claim until exact build and HTTP verification.
- GA4 actual dedicated web stream verified, enhanced measurement OFF. GTM dedicated web container has unpublished Google base and manual page_view QA tags with automatic pageviews/ad signals disabled, additional analytics consent, canonical location, explicit blank referrer and fail-closed base sequencing. Base once-per-page; actual redaction/referrer network behavior remains unverified; no publication. Clarity dedicated project saved Strict masking and verified after reload, uninstalled. Tawk and Calendly provider URLs verified; public preview external integrations intentionally disabled, no contact traffic or real collection.
- Provider draft review exposed GTM dataLayer v2 persistence: previous optional item/category/tenure/depth/campaign/ecommerce can otherwise survive unrelated pushes. Fix keeps strict event validation, clears all absent reviewed fields explicitly, and clears stale ecommerce on non-cart events. New regression test covers mixed events and campaign removal. Hosted validation pending. No generic event tag publication or independent production acceptance.

## CP012: public preview verified and source-generated support knowledge
- CP011 exact SHA 10a2d52696069975daf16ebe05402140c304e67f: all three hosted workflows passed (52858406093, 52858406178, 52858406136). Cloudflare exact separate public preview deployment ca00b7b9 succeeded and actual PC Chrome homepage/pricing rendered six wings, official four plan amounts, catalog and fallback inquiry; no sign-in or submitted forms. External GTM/Tawk/Calendly runtime disabled; no production or DNS change. This is not the canonical production site or real provider network acceptance.
- Owner requested comprehensive Tawk customer support knowledge. Added deterministic draft-only export from the existing DR-PRICING-MASTER-001 public catalog, not a second price authority. Fifteen articles cover six wings/60 exact service prices and units, all managed plans including Essentials, engagement discounts, quotes, onboarding, billing, privacy/escalation, scope boundaries and all ten existing FAQs. Structured tests pin catalog coverage and reject duplicate/unknown wing records. Run `node apps/website/scripts/export-support-kb.mjs` to export current public knowledge as JSON; content is explicitly draft review required, no provider call, no credentials or private data. Free Tawk branded KB wizard prepared, not confirmed created because owner PC input interrupted; no articles published. Verify AI/free quotas, source accuracy, human escalation and actual provider behavior separately; no 24/7, sales, response or resolution guarantee beyond written scope.

## CP013: website-wide voluntary support links and actual public help center
- CP012 exact SHA 34e246010d8e48991d2b2a4d49b91fefb4622b89: all three hosted workflows green (52859249050 both Nexto jobs, 52859249069 static, 52859249051 gateway). Public preview deployment successful; generated support export tests passed.
- Owner expressly requested Tawk free activation. Provider Help Center created, four approved top-level categories, first four public articles published with source-exact content. Public help center opened without authentication and discount search returned the correct article. Remaining generated content and free AI eligibility/behavior are still in progress, no 24/7 or unlimited assistance claim.
- Added shared voluntary support rail for both Nexto routes and exact classified legacy public HTML, excluded share/offline/error/private/unknown routes. Native external links open only on visitor action, no provider script/iframe added by rail, no URL/personal prefill/referrer, native email fallback, accessible focus and responsive layout without fixed overlay. Existing explicit consent-gated contact component retained. Provider build variables verified only for Tawk and public help center in owner-authorized public preview; GTM and Calendly remain disabled there, production config/MAIN/DNS untouched. Actual widget/KB navigation, browser checks and final CI pending on exact new source.
