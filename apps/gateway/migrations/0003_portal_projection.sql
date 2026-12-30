-- Add fifth destination while preserving all prior rows, references, lease/delivery history.
-- Wrangler D1 migration must apply this as one transactional unit. Verify backup/restore before any real rollout.
-- step 1
CREATE TABLE integration_outbox_v3 (
  id TEXT PRIMARY KEY,
  lead_id TEXT NOT NULL REFERENCES leads(id),
  entity_version INTEGER NOT NULL CHECK (entity_version > 0),
  destination TEXT NOT NULL CHECK (destination IN ('hubspot','sheets','founder_alert','customer_ack','portal')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','leased','done','dead')),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  next_retry_at INTEGER NOT NULL,
  lease_token TEXT,
  lease_expires_at INTEGER,
  last_outcome TEXT,
  completed_at INTEGER,
  provider_reference TEXT,
  first_attempt_at INTEGER,
  request_fingerprint TEXT,
  UNIQUE (lead_id,entity_version,destination),
  CHECK ((status = 'leased') = (lease_token IS NOT NULL AND lease_expires_at IS NOT NULL)),
  CHECK ((status = 'done') = (completed_at IS NOT NULL AND provider_reference IS NOT NULL))
);
-- step 2
INSERT INTO integration_outbox_v3 (id,lead_id,entity_version,destination,status,attempt_count,next_retry_at,lease_token,lease_expires_at,last_outcome,completed_at,provider_reference,first_attempt_at,request_fingerprint)
SELECT id,lead_id,entity_version,destination,status,attempt_count,next_retry_at,lease_token,lease_expires_at,last_outcome,completed_at,provider_reference,first_attempt_at,request_fingerprint FROM integration_outbox;
-- step 3
DROP TRIGGER accept_lead;
-- step 4
DROP TABLE integration_outbox;
-- step 5
ALTER TABLE integration_outbox_v3 RENAME TO integration_outbox;
-- step 6
CREATE INDEX outbox_due ON integration_outbox(status,next_retry_at);
-- step 7
CREATE INDEX outbox_lease ON integration_outbox(status,lease_expires_at);
-- step 8
INSERT INTO integration_outbox (id,lead_id,entity_version,destination,next_retry_at)
SELECT id||':'||version||':portal',id,version,'portal',unixepoch(created_at)*1000 FROM leads;
-- step 9
CREATE TRIGGER accept_lead AFTER INSERT ON leads BEGIN
  INSERT INTO lead_consent VALUES (NEW.id,json_extract(NEW.payload_json,'$.noticeVersion'),json_extract(NEW.payload_json,'$.marketingConsent'),NEW.created_at);
  INSERT INTO lead_audit VALUES (NEW.id || ':accepted',NEW.id,'accepted','public_intake',NEW.created_at,NULL,'new');
  INSERT INTO integration_outbox (id,lead_id,entity_version,destination,next_retry_at) VALUES
    (NEW.id || ':1:hubspot',NEW.id,1,'hubspot',unixepoch(NEW.created_at)*1000),
    (NEW.id || ':1:sheets',NEW.id,1,'sheets',unixepoch(NEW.created_at)*1000),
    (NEW.id || ':1:founder_alert',NEW.id,1,'founder_alert',unixepoch(NEW.created_at)*1000),
    (NEW.id || ':1:customer_ack',NEW.id,1,'customer_ack',unixepoch(NEW.created_at)*1000),
    (NEW.id || ':1:portal',NEW.id,1,'portal',unixepoch(NEW.created_at)*1000);
END;
