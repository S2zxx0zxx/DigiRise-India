-- Append-only privacy review ledger. No existing record mutation or deletion.
-- step 1
CREATE TABLE privacy_requests (
  id TEXT PRIMARY KEY,
  contact_id TEXT NOT NULL REFERENCES contacts(id),
  lead_id TEXT NOT NULL REFERENCES leads(id),
  kind TEXT NOT NULL CHECK(kind IN ('access','correction','erasure','suppression')),
  verification_key TEXT NOT NULL,
  policy_key TEXT NOT NULL,
  fingerprint TEXT NOT NULL,
  created_at TEXT NOT NULL
);
-- step 2
CREATE INDEX privacy_contact ON privacy_requests(contact_id,kind);
-- step 3
CREATE TABLE privacy_review_targets (
  request_id TEXT NOT NULL REFERENCES privacy_requests(id),
  target TEXT NOT NULL CHECK(target IN ('canonical','hubspot','sheets','portal','brevo','calendar','tally','backups')),
  status TEXT NOT NULL DEFAULT 'review_required' CHECK(status IN ('review_required','owner_attested','lawful_hold')),
  PRIMARY KEY(request_id,target)
);
-- step 4
CREATE TABLE privacy_review_events (
  event_key TEXT PRIMARY KEY,
  request_id TEXT NOT NULL REFERENCES privacy_requests(id),
  target TEXT NOT NULL,
  disposition TEXT NOT NULL CHECK(disposition IN ('owner_attested','lawful_hold')),
  evidence_key TEXT NOT NULL,
  fingerprint TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  FOREIGN KEY(request_id,target) REFERENCES privacy_review_targets(request_id,target)
);
-- step 5
CREATE TRIGGER privacy_initialize AFTER INSERT ON privacy_requests BEGIN
  INSERT INTO privacy_review_targets(request_id,target) VALUES
    (NEW.id,'canonical'),(NEW.id,'hubspot'),(NEW.id,'sheets'),(NEW.id,'portal'),
    (NEW.id,'brevo'),(NEW.id,'calendar'),(NEW.id,'tally'),(NEW.id,'backups');
  INSERT INTO followup_stop_events(event_key,contact_id,reason,source,occurred_at,registered_at,fingerprint)
    SELECT 'privacy:'||NEW.id,NEW.contact_id,'optout','internal',NEW.created_at,NEW.created_at,NEW.fingerprint
    WHERE NEW.kind='suppression';
END;
-- step 6
CREATE TRIGGER privacy_review_apply AFTER INSERT ON privacy_review_events BEGIN
  UPDATE privacy_review_targets SET status=NEW.disposition WHERE request_id=NEW.request_id AND target=NEW.target AND status<>'lawful_hold';
END;
