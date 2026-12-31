# DR-GRIS Sheets projection receiver (candidate only)

## Boundary

This directory is source-only. It is not deployed. It is not the canonical lead
database or financial authority. It receives one signed gateway projection of an
accepted lead (version 1) and writes only authorized report rows. It is not an
arbitrary sheet API. No raw visitor data, message body, inferred budget, or secrets
are projected. Actual owner account, staging sheet, retention/backup, quota and
end-to-end acceptance remain release prerequisites.

## Deployment prerequisites

1. Sign into the **authorized DigiRise business Google account**, not an unrelated
   Google login. Reuse the owner-only business workbook and create an isolated,
   owner-only **staging** copy with the same 17 tabs and headers for provider tests.
   Never paste real customer data into the staging workbook.
2. Create or recover an Apps Script project in that account, add the source and
   V8 manifest, and enable the Google Sheets v4 advanced service. Verify actual
   account execution/API scopes and quota. No unrelated service or paid feature.
3. Set Script Properties `DR_PROJECTION_WORKBOOK_ID` (staging first),
   `DR_PROJECTION_SECRET` (a cryptographic random shared secret, at least 32
   characters, same secret in gateway encrypted environment), and
   `DR_PROJECTION_ENABLED=false`. Never put secret values in repository source,
   screenshots, request URLs, email, or chat.
4. Deploy owner-executed versioned web app only after security review approves
   HMAC-protected server-to-server access. Google may require a separate
   authorization step and applicable account security controls. If the account
   will not allow the necessary restricted deployment/access, keep disabled and
   select an explicitly authorized technical path later. Record exact version and
   rollback. Do not disable account protection or enable public table sharing.
5. Set `DR_PROJECTION_ENABLED=true` only in controlled staging with correct
   gateway endpoint and secret. The gateway must verify the exact returned
   reference/job ID, not simply HTTP 200. Stop on schema/ownership mismatch.
6. Test one synthetic accepted lead and retry, concurrent duplicate, tampered
   signature, stale timestamp, leading-formula-like literal text, storage/provider
   failure and reconciliation. Verify every projected row and no duplicates.
   Test backup/restore and quotas in isolated environment. Clean up test data
   only from staging. Never test with real customer/financial records.
7. Production enablement requires all applicable contract gates, actual
   entitlement, secret rotation procedure, preserved records, secure owner-only
   file, tested rollback and authorized release. Keep flags disabled otherwise.

## Request and response

POST Content-Type application/json, max 12,000-character request. Exact outer
shape: `{version:1,timestamp,payload,signature}`. `timestamp` is integer Unix
seconds within 300 seconds. `payload` is unpadded base64url UTF-8 JSON. HMAC
SHA-256 hex lowercase over the exact string timestamp + newline + payload.
Inner payload:

- `jobId`: canonical UUID + `":1:sheets"`
- `reference`: `"DR-"` + same lowercase UUID
- `contactId`: canonical contact UUID
- `kind`, `status`, `createdAt`: gateway accepted record fields
- `estimate`: null (not a quotation or inferred numeric budget)
- `data`: exactly the approved allowed contact / item / consent fields
  (kind, name, normalized email, optional phone, optional planId/tenure,
  optional serviceIds, boolean marketingConsent, noticeVersion DR-LEADS-001)

Success: `{ok:true,reference,jobId}` only after observed provider batch
acknowledgement or consistency-verified replay. Apps Script ContentService can
return HTTP 200 on failure; require body fields, not status alone.
Errors `quota` and `unavailable` are retryable with bounded gateway outbox
backoff; other stable error codes require manual review. Provider exception text
never leaves the script. The Apps Script redirect may deliver ContentService
JSON through Google's content host; gateway must handle only the expected
HTTPS Google response without forwarding signed body/credentials broadly.

Projection uses only stable sheet names, explicit row/header maps, script lock
and one Sheets Values.batchUpdate with valueInputOption RAW to preserve literal
values instead of formulas. It checks zero duplicate/orphan stable keys, preserves
contact suppression/status/history and refuses conflicting email identity. Cap:
10,000 rows per sheet, exact owner-controlled schema; further growth requires
capacity review, not silent overwrite. Automation Logs contain outcome metadata,
not raw request bodies.

## Local synthetic tests

```sh
node --test projection.test.mjs
```

These are mocked Advanced Sheets service and local HMAC test fixtures, **not** test
credentials, real provider linkage, quota verification or end-to-end acceptance.

# Owner daily IST projection report (Build 12–13 candidate)

`Reporting.gs` is kept in the same **private owner-controlled Apps Script
project**, not a new dashboard/workbook. It is separate from the public HMAC
receiver. It reads the exact workbook headers and only selected columns from
Overview, Traffic, Leads, Meetings, Quotations, Payments, Follow-ups, Marketing,
Revenue and Automation Logs. It never reads Contacts, messages, raw errors,
visitor IDs, document URLs, or private tokens. No names, customer references,
order IDs or provider reference values are emitted in the aggregate summary.

## Report semantics and limitations

- Daily report covers the preceding **closed IST calendar day**, with UTC
  timestamps retained. It distinguishes a source-projected numerical zero
  from no row, missing field, invalid data, stale source watermark and a
  reconciliation not marked complete. Default watermark freshness limit: 36
  hours, configurable to 1–168; a watermark must also be at/after that day's
  close. A UTC timestamp alone is a watermark, not external provider evidence.
- Visitors, sessions, accepted/qualified/hot leads, confirmed meetings,
  pending quotes, paid/refunded orders, failed workflows and follow-ups use
  the Overview's actual numeric aggregate fields. When per-currency rows carry
  identical counts, they are displayed only once. Conflicting counts or
  ambiguous rows are unavailable, not summed or chosen arbitrarily.
- Reported daily money comes only from **one explicit reconciled Revenue row
  per currency/day**, with a stable reconciliation ID and valid safe integer
  minor units. Gross collected, refund, fee, fee tax, settlement, recognized
  revenue and expenses remain separate. Never sums currencies or derives
  paid revenue from selected carts, accepted lead rows, payment redirects,
  or current payment status. Multiple unknown-scope rows for one currency/day
  and duplicate reconciliation IDs require review. Exact same-currency
  amounts are compared with Overview; a matching projection is not equivalent
  to authoritative provider settlement proof.
- Supporting observations are partial projection diagnostics only: accepted
  lead record counts by original submitted timestamp, provider-referenced
  scheduled meetings by start (not booking creation), current quote queue,
  payment structure anomalies, workflow failures/retries and due follow-up
  candidates. A failed structural check is explicitly surfaced. The report
  will not send a follow-up, process payments, or replay jobs. No cross-channel
  unique visitors are summed from Traffic/Marketing projections.
- A report with absent/invalid required aggregates or mismatches remains
  PARTIAL_OR_REVIEW. `providerAcceptanceVerified` is always false; native
  provider data, quota, preview/runtime, privacy and release gates require
  real independent evidence.

## Controlled setup (not deployed)

1. Complete the HMAC projection setup above with the correct DigiRise business
   account; use the isolated staging copy and synthetic records only.
2. Keep `DR_REPORT_ENABLED=false` (default absence is disabled). Once the
   operator has verified workbook ownership and the controlled staging
   workbook, set `DR_REPORT_MAX_AGE_HOURS=36` if desired and
   `DR_REPORT_ENABLED=true`. Run `drDailyReport` manually in staging; it
   reads the projection using the existing ID and stores one redacted
   aggregate JSON summary and latest attempt in owner Script Properties
   (`DR_REPORT_LAST_SUMMARY`, `DR_REPORT_LAST_ATTEMPT`). It creates no
   worksheet, never mutates a workbook, sends no external message, and
   preserves the previous summary if the provider read fails.
3. Run `drReadLatestDailyReport` in the owner project to inspect summary
   and latest attempt. A missing/disabled/stale/blocked result is explicit;
   do not share script property values or include them in public logs. Report
   values are aggregate business data and still private.
4. Once source tests and controlled live provider evidence pass, explicitly
   authorize the minimum Apps Script `script.scriptapp` scope for the optional
   scheduler. Confirm actual free account quotas. Set
   `DR_REPORT_TRIGGER_ALLOWED=true` only at the time of approved owner
   installation. Run `drInstallDailyReportTrigger` **manually** once.
   It is idempotent for an existing handler; an existing trigger's cadence
   is not inferred. Inspect the actual Trigger panel and verify it is the
   owner-created daily `drDailyReport` trigger within **09:00–09:59 IST**.
   Apps Script time-driven triggers do not guarantee an exact 09:00 minute.
   Never create a duplicate. Disable `DR_REPORT_TRIGGER_ALLOWED` afterward
   so source cannot accidentally install more. Confirm actual execution with
   a controlled prior-day projection, partial/missing/stale cases, and failure
   run preserving prior evidence.
5. If rollback is needed, set `DR_REPORT_ENABLED=false` and
   `DR_REPORT_TRIGGER_ALLOWED=false`; verify disabled behavior and remove
   only the authorized scheduled trigger in the Apps Script Trigger UI.
   Do not remove unrelated user triggers or erase historical projection rows.
6. Production activation and any later external report delivery require
   independent contract acceptance, authorized actual account and destination,
   and existing Founder/Admin workspace integration. This candidate has no
   email/API send logic and does not create or deploy a trigger during tests.

## Synthetic reporting tests

```sh
node --test projection.test.mjs reporting.test.mjs
```

The mocks exercise exact header readback, IST boundary, missing and stale
watermarks, observed zero, per-currency separation, unreconciled/mismatched
amounts, no paid-revenue inference, duplicate/malformed records, suppression,
report failure preservation, source-only disabled default, and idempotent
mock trigger configuration. No owner customer data, credentials, real API
messages or real trigger are used. Actual scheduled report/provider acceptance
is still blocked until the correct owner business Google session and controlled
staging integration exist.
