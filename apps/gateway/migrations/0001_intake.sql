-- Additive candidate schema. Never apply to an existing production database blindly.
PRAGMA foreign_keys = ON;
CREATE TABLE contacts (
  id TEXT PRIMARY KEY,
  email_key TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE leads (
  id TEXT PRIMARY KEY,
  public_reference TEXT NOT NULL UNIQUE,
  contact_id TEXT NOT NULL REFERENCES contacts(id),
  kind TEXT NOT NULL CHECK (kind IN ('project','contact','audit','plan','cart','quotation','consultation','partner','feedback')),
  request_key TEXT NOT NULL UNIQUE,
  request_fingerprint TEXT NOT NULL,
  turnstile_key TEXT NOT NULL UNIQUE,
  -- Validated immutable submission; excludes CAPTCHA, raw IP, arbitrary campaign/referrer, and client prices.
  payload_json TEXT NOT NULL CHECK (json_valid(payload_json)),
  estimate_json TEXT CHECK (estimate_json IS NULL OR json_valid(estimate_json)),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','qualified','closed','cancelled')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at TEXT NOT NULL
);
CREATE TABLE lead_consent (
  lead_id TEXT PRIMARY KEY REFERENCES leads(id),
  notice_version TEXT NOT NULL,
  marketing INTEGER NOT NULL CHECK (marketing IN (0,1)),
  accepted_at TEXT NOT NULL
);
CREATE TABLE integration_outbox (
  id TEXT PRIMARY KEY,
  lead_id TEXT NOT NULL REFERENCES leads(id),
  entity_version INTEGER NOT NULL CHECK (entity_version > 0),
  destination TEXT NOT NULL CHECK (destination IN ('hubspot','sheets','founder_alert','customer_ack')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','leased','done','dead')),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  next_retry_at INTEGER NOT NULL,
  lease_token TEXT,
  lease_expires_at INTEGER,
  last_outcome TEXT,
  completed_at INTEGER,
  provider_reference TEXT,
  UNIQUE (lead_id,entity_version,destination),
  CHECK ((status = 'leased') = (lease_token IS NOT NULL AND lease_expires_at IS NOT NULL)),
  CHECK ((status = 'done') = (completed_at IS NOT NULL AND provider_reference IS NOT NULL))
);
CREATE INDEX outbox_due ON integration_outbox(status, next_retry_at);
CREATE INDEX outbox_lease ON integration_outbox(status, lease_expires_at);
CREATE INDEX leads_contact ON leads(contact_id);
CREATE TABLE lead_audit (
  id TEXT PRIMARY KEY,
  lead_id TEXT NOT NULL REFERENCES leads(id),
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT NOT NULL
);
-- Persist audit, privacy choices and all destinations atomically with the accepted lead.
CREATE TRIGGER accept_lead AFTER INSERT ON leads BEGIN
  INSERT INTO lead_consent VALUES (NEW.id,json_extract(NEW.payload_json,'$.noticeVersion'),json_extract(NEW.payload_json,'$.marketingConsent'),NEW.created_at);
  INSERT INTO lead_audit VALUES (NEW.id || ':accepted',NEW.id,'accepted','public_intake',NEW.created_at,NULL,'new');
  INSERT INTO integration_outbox (id,lead_id,entity_version,destination,next_retry_at) VALUES
    (NEW.id || ':1:hubspot',NEW.id,1,'hubspot',unixepoch(NEW.created_at)*1000),
    (NEW.id || ':1:sheets',NEW.id,1,'sheets',unixepoch(NEW.created_at)*1000),
    (NEW.id || ':1:founder_alert',NEW.id,1,'founder_alert',unixepoch(NEW.created_at)*1000),
    (NEW.id || ':1:customer_ack',NEW.id,1,'customer_ack',unixepoch(NEW.created_at)*1000);
END;
CREATE TABLE intake_rate (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL CHECK (hits > 0),
  expires_at INTEGER NOT NULL
);
CREATE INDEX intake_rate_expiry ON intake_rate(expires_at);
