# DR-GRIS-DOT-FINAL-001 — acceptance checkpoint

Owner contract SHA256 d4b2e6547a0f92e3bfd5ebba2b8c9f19285acb71799deb5c67f363a9b5f. This is evidence status, not final acceptance; 22 candidate-verified, 25 partial, 7 blocked (54 total). No mandatory row is marked final production accepted by this snapshot. Candidate means relevant isolated/source/hosted evidence exists; partial means actual behavior or scope remains unverified; blocked means specific provider, owner, legal, migration, or final release dependency prevents completion. Reassess with exact actual results, do not infer success from deployment preview or tests.

| Contract gate | Status | Current evidence | Remaining acceptance |
|---|---|---|---|
| TEST-A01 | CANDIDATE | Existing UI preserved; exact hosted candidate + public preview actual Chrome. | Final production regression. |
| TEST-A02 | CANDIDATE | Five hosted responsive viewports and actual desktop preview. | Final production/device comparison. |
| TEST-A03 | PARTIAL | Source event allowlist; actual GTM unpublished base/page-view/generic 22/cart 3, eight optional DLVs and official Clarity tag with exact replay consent gates verified. | Actual Tag Assistant consent/replay/withdrawal, GA4 DebugView page_view receipt and exact Clarity recording playback on loopback QA; full retained-event/network and production verification remain. |
| TEST-A04 | PARTIAL | Source/mock deduplication and optional DLV clearing tested. | Actual GA4 page-view tag once on each sampled route; one received blog page_view in DebugView; full actual event dedupe matrix pending. |
| TEST-A05 | CANDIDATE | Source/browser consent and withdrawal plus actual Tag Assistant grant/deny/revoke, ad consent always denied, actual one Clarity replay of explicitly opted-in blog and no subsequent page_view. | Full production consent acceptance, complete network trace and all page-scope checks. |
| TEST-A06 | PARTIAL | Strict Clarity masking and official unpublished tag gates independently read back; sanitized source and mock checks. | GA4 canonical blog URL/no page_referrer/raw localhost in inspected parameters; actual Clarity playback strict masked text on authorized local blog; complete network PII review pending. |
| TEST-A07 | CANDIDATE | Service catalog and discovery hosted/browser tests. | Final integrated production release. |
| TEST-A08 | CANDIDATE | Pinned 60 catalog rates and managed plan arithmetic; actual preview amounts. | Production reconciliation. |
| TEST-A09 | CANDIDATE | Hosted cart persistence tests. | Production regression. |
| TEST-A10 | PARTIAL | Native form code and synthetic browser; isolated Worker, actual Free Turnstile widget and two secret bindings verified; controlled rejection, no genuine token. | Actual genuine Turnstile token and durable HTTPS staging form submission. |
| TEST-A11 | PARTIAL | Actual Tawk preview message, AI response and closed historical transcript verified; floating chat home/pricing browser passed. | Verified WhatsApp actual and production chat acceptance. |
| TEST-A12 | PARTIAL | Calendly existing free consultation, provider-confirmed booking settings/optional preparation question, public booking page, cancellation guidance and canonical confirmation link; actual Home/Pricing/Leads voluntary CTA and lead click verified; account-wide automatic Notetaker joining disabled and read back; restricted token approved but not generated; signed webhook synthetic. | Controlled real create, cancel, reschedule and webhook. |
| TEST-A13 | PARTIAL | Actual D1 migrations, staged atomic synthetic lead and five destinations; Worker disabled. | Real HTTPS staging intake acceptance. |
| TEST-A14 | BLOCKED | HubSpot approved unique dr_lead_reference and default pipeline read verified with owner-created, securely stored five-scope service key; no CRM record mutation. Candidate safeguards revalidate exact incoming stage, consent/cutoff/privacy and current lease before outbound calls, hold mismatches and avoid orphan contact creation; 61/61 gateway unit tests plus local Workerd/D1 with fully mocked CRM HTTP, durable verified acknowledgement and older queued/held rows not sent. Existing pipeline style mutation remains denied. Explicit default-off contact-only staging candidate holds an honest pending contact-only receipt, with no completed deal, and later upgrade must verify same contact identity and genuine incoming stage. | Approved valid incoming stage mapping (do not misrepresent appointments), legal notice/cutoff, secure runtime token binding, controlled synthetic sync/readback and provider dedup/failure tests. |
| TEST-A15 | CANDIDATE | Actual D1 unique duplicate rollback; source idempotency verified. | End-to-end provider dedupe. |
| TEST-A16 | BLOCKED | Brevo Free workspace and empty opt-in list. | Verified sender/template and controlled actual founder alert. |
| TEST-A17 | BLOCKED | Outbox acknowledgment adapter source. | Verified customer template and actual bounded acknowledgment. |
| TEST-A18 | PARTIAL | Opt-in stop/suppression source and synthetic callback tests. | Actual provider stop feed and opt-out. |
| TEST-A19 | CANDIDATE | Portal pinned server quote calculation and hosted emulator tests. | Actual founder review and staged binding. |
| TEST-A20 | BLOCKED | Owner switched selected provider to PayU; existing separate DigiRise merchant and sandbox observed, canonical website submitted and persisted after reload, provider review pending; FinCoPilot untouched. Public source removes obsolete gateway claims (56/56 local tests). Existing isolated payment fixtures are not PayU acceptance. | Verified website approval, actual legal policy and account requirements, isolated protected test credentials, reachable signed callback, authoritative Verify Payment and controlled test checkout pending. No live activation. |
| TEST-A21 | PARTIAL | Hosted test checkout failure/cancel fixtures. | Real test-mode failure and cancellation. |
| TEST-A22 | PARTIAL | Signed synthetic duplicate callbacks rejected/deduped. | Actual provider callback replay. |
| TEST-A23 | CANDIDATE | Hosted synthetic guest access isolation and scoped checkout. | Real staged identities/guest project. |
| TEST-A24 | PARTIAL | Private draft Docs and secure guest PDF source/fixture. | Real scoped document permission and invoice acceptance. |
| TEST-A25 | PARTIAL | Turnstile source, exact staging widget and secret bindings verified; one actual HTTP403 without recognizable error; no token from managed test. | Actual genuine token success, replay rejection and provider error classification. |
| TEST-A26 | PARTIAL | No source secrets; Worker redaction; Turnstile and independent staging HMAC secret bindings read back; no secret values exposed. | Actual bound-secret runtime validation and rotation rehearsal. |
| TEST-A27 | PARTIAL | Retries, uncertain recovery and error handling mocked. | Actual provider failure/recovery. |
| TEST-A28 | PARTIAL | Cloudflare Free, D1 free, Brevo/Tawk free verified. | All other actual provider entitlements/load limits. |
| TEST-A29 | PARTIAL | Apps Script reporting source tests, private workbook binding. | Real validated signed projections and report reconciliation. |
| TEST-A30 | PARTIAL | Cloudflare public preview deploy, D1 rollback and exact disabled Worker. | Controlled final deployment/rollback. |
| TEST-E01 | PARTIAL | Static 40 HTML/control inventory, actual representative samples. | Complete every retained runtime action audit. |
| TEST-E02 | CANDIDATE | Hosted frontend, portal and reproducible verified Worker bundle. | Final exact production artifact. |
| TEST-E03 | CANDIDATE | Hosted audits and source dependency review. | Final deployment dependency/advisory scan. |
| TEST-E04 | PARTIAL | PWA/SEO source, canonical GSC verified, preview noindex actual. | Correct production sitemap, redirects and live PWA. |
| TEST-E05 | CANDIDATE | Hosted emulator unauthenticated denial. | Real secure staging identity. |
| TEST-E06 | CANDIDATE | Hosted emulator cross-partner authorization denial. | Real isolated staging user verification. |
| TEST-E07 | CANDIDATE | Hosted emulator founder authorization and quote path. | Actual owner MFA/identity migration acceptance. |
| TEST-E08 | CANDIDATE | Hosted source/identity revocation tests. | Actual staged provider revoked identity. |
| TEST-E09 | CANDIDATE | Hosted authorization financial mutation tests. | Actual isolated staged provider identities. |
| TEST-E10 | PARTIAL | Preserved source records; owner reported production backup and deny rules. | Verified backup/export/identity migration preservation. |
| TEST-E11 | CANDIDATE | Pinned catalog/tenure shared math and tests. | Final quote reconciliation. |
| TEST-E12 | CANDIDATE | Synthetic amount/currency mismatch checks. | Actual test merchant mismatch. |
| TEST-E13 | CANDIDATE | Signed webhook invalid signature source/local tests. | Actual provider signature rejection. |
| TEST-E14 | PARTIAL | Synthetic settlement/refund/ordering reconciliation. | Verified test-mode provider order/refund reconciliation. |
| TEST-E15 | PARTIAL | Actual D1 atomic integrity, source queue/retry/quota. | Actual staged provider fault tests. |
| TEST-E16 | PARTIAL | Actual staging D1 SQL export restored into isolated SQLite, six migrations, 16 business tables and zero violations/records. | Actual production data backup and isolated restore rehearsal. |
| TEST-E17 | CANDIDATE | Source and browser private-cache protections tested. | Actual staging identity/cache inspection. |
| TEST-E18 | CANDIDATE | Actual hosted synthetic cross-tab/withdrawal/storage failure tests. | Real tag behavior after withdrawal. |
| TEST-E19 | PARTIAL | Allowlist/sanitized payload and Strict masking source. | GA4 DebugView inspected canonical URL/direct referrer class; Clarity actual localhost blog recording masked, no private/form data; full real provider network and URL privacy scope pending. |
| TEST-E20 | PARTIAL | Verified owner Cloudflare Free zone/D1/Worker; Vercel Hobby commercial block; local workerd portal SDK import and 10/10 disabled API probes; additive transport candidate added to portal PR #3, 108/108 Node tests and 10/10 workerd on CP017, with byte-identical catalog hash checks. | Actual disabled Free portal Worker uploaded/readback exact, no routes/secrets; compliant canonical hosting/cutover, enabled identity/DB/provider runtime and resource budgets pending. |
| TEST-E21 | CANDIDATE | No extra spend; Free Cloudflare/Tawk and no overage readback. | Final all-provider cost caps. |
| TEST-E22 | BLOCKED | Several accounts configured; real backend providers incomplete. | Full real provider configuration, secrets and integration. |
| TEST-E23 | BLOCKED | Canonical domain attached pending; DNS mirror, preview healthy. | Verified production canonical DNS/TLS/health. |
| TEST-E24 | BLOCKED | Exact public/portal draft PRs and CI evidence. | All required gates then final MAIN merge and rollback proof. |
