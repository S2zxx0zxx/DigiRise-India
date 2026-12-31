-- Additive: record an outbound email attempt before provider submission.
ALTER TABLE integration_outbox ADD COLUMN first_attempt_at INTEGER;
ALTER TABLE integration_outbox ADD COLUMN request_fingerprint TEXT;
CREATE TABLE provider_daily_quota (
  bucket TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL CHECK(attempts > 0),
  expires_at INTEGER NOT NULL
);
CREATE INDEX provider_quota_expiry ON provider_daily_quota(expires_at);
