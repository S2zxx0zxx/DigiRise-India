# Staging-only signed Sheets projection
This receiver is a candidate, not a deployed Apps Script or evidence of actual provider synchronization. The owner's private 17-tab workbook is created and headers/protections verified; no private workbook ID, service secret, customer record or public sharing is committed.

Use only the authorized business Google account with the existing workbook. Review the manifest and least privilege (Apps Script Sheets scopes can be broad), enable the advanced Sheets v4 service only in the approved script, configure the workbook ID and shared HMAC key as encrypted/Script Properties with access restricted to the owner. Use the exact setting names in Projection.gs; do not expose the key in code or logs. The gateway and receiver use versioned timestamped signed envelopes; reject unexpected fields and replay/duplicate IDs. Install the web app only after entitlement and its access policy are approved, and confirm a controlled synthetic write/ack with no PII in logs. Never make the workbook shared publicly.

Tests: `node --test integrations/google-apps-script/projection.test.mjs` uses mock Sheets transport and does not write to Google.
