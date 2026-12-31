-- Additive, opt-in only contact suppression and bounded follow-up queue. No historical backfill/enrollment on migration.
-- step 1
CREATE TABLE followup_enrollments (
  contact_id TEXT PRIMARY KEY REFERENCES contacts(id),
  lead_id TEXT NOT NULL UNIQUE REFERENCES leads(id),
  consent_at TEXT NOT NULL,
  notice_version TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  state TEXT NOT NULL DEFAULT 'active' CHECK(state IN ('active','stopped','complete','failed'))
);
-- step 2
CREATE TABLE followup_jobs (
  id TEXT PRIMARY KEY,
  lead_id TEXT NOT NULL REFERENCES followup_enrollments(lead_id),
  step INTEGER NOT NULL CHECK(step BETWEEN 1 AND 3),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','leased','done','dead','stopped')),
  due_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  next_retry_at INTEGER NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK(attempt_count>=0),
  lease_token TEXT,
  lease_expires_at INTEGER,
  stopped_lease_token TEXT,
  first_attempt_at INTEGER,
  request_fingerprint TEXT,
  last_outcome TEXT,
  completed_at INTEGER,
  provider_reference TEXT,
  UNIQUE(lead_id,step),
  CHECK(expires_at>due_at),
  CHECK((status='leased')=(lease_token IS NOT NULL AND lease_expires_at IS NOT NULL)),
  CHECK((completed_at IS NULL)=(provider_reference IS NULL)),
  CHECK(status<>'done' OR completed_at IS NOT NULL)
);
-- step 3
CREATE INDEX followup_due ON followup_jobs(status,next_retry_at,expires_at);
-- step 4
CREATE INDEX followup_message_reference ON followup_jobs(provider_reference) WHERE provider_reference IS NOT NULL;
-- step 5
CREATE TABLE followup_stop_events (
  event_key TEXT PRIMARY KEY,
  contact_id TEXT NOT NULL REFERENCES contacts(id),
  reason TEXT NOT NULL CHECK(reason IN ('reply','optout','rejected','converted','closed','consent_not_renewed','bounce','spam','blocked')),
  source TEXT NOT NULL CHECK(source IN ('internal','brevo_event','brevo_reply','local_state')),
  occurred_at TEXT NOT NULL,
  registered_at TEXT NOT NULL,
  fingerprint TEXT NOT NULL
);
-- step 6
CREATE TABLE followup_suppressions (
  contact_id TEXT PRIMARY KEY REFERENCES contacts(id),
  stop_event_key TEXT NOT NULL UNIQUE REFERENCES followup_stop_events(event_key),
  reason TEXT NOT NULL,
  registered_at TEXT NOT NULL
);
-- step 7
CREATE TRIGGER followup_guard_enrollment BEFORE INSERT ON followup_enrollments BEGIN
  SELECT CASE WHEN NOT EXISTS(
    SELECT 1 FROM leads l JOIN lead_consent c ON c.lead_id=l.id
    WHERE l.id=NEW.lead_id AND l.contact_id=NEW.contact_id AND l.kind IN ('project','contact','audit','plan','cart','quotation','consultation')
      AND l.status IN ('new','qualified') AND c.marketing=1 AND json_extract(l.payload_json,'$.marketingConsent')=1 AND c.notice_version='DR-LEADS-001'
      AND c.accepted_at=NEW.consent_at AND c.notice_version=NEW.notice_version
      AND NOT EXISTS(SELECT 1 FROM followup_suppressions s WHERE s.contact_id=NEW.contact_id)
  ) THEN RAISE(ABORT,'followup consent required') END;
END;
-- step 8
CREATE TRIGGER followup_schedule AFTER INSERT ON followup_enrollments BEGIN
  INSERT INTO followup_jobs(id,lead_id,step,due_at,expires_at,next_retry_at)
  SELECT NEW.lead_id||':1:followup:1',NEW.lead_id,1,unixepoch(created_at)*1000+86400000,unixepoch(created_at)*1000+172800000,unixepoch(created_at)*1000+86400000 FROM leads WHERE id=NEW.lead_id;
  INSERT INTO followup_jobs(id,lead_id,step,due_at,expires_at,next_retry_at)
  SELECT NEW.lead_id||':1:followup:2',NEW.lead_id,2,unixepoch(created_at)*1000+259200000,unixepoch(created_at)*1000+345600000,unixepoch(created_at)*1000+259200000 FROM leads WHERE id=NEW.lead_id;
  INSERT INTO followup_jobs(id,lead_id,step,due_at,expires_at,next_retry_at)
  SELECT NEW.lead_id||':1:followup:3',NEW.lead_id,3,unixepoch(created_at)*1000+604800000,unixepoch(created_at)*1000+691200000,unixepoch(created_at)*1000+604800000 FROM leads WHERE id=NEW.lead_id;
END;
-- step 9
CREATE TRIGGER followup_apply_stop AFTER INSERT ON followup_stop_events BEGIN
  INSERT INTO followup_suppressions(contact_id,stop_event_key,reason,registered_at) VALUES(NEW.contact_id,NEW.event_key,NEW.reason,NEW.registered_at) ON CONFLICT(contact_id) DO NOTHING;
  UPDATE followup_enrollments SET state='stopped' WHERE contact_id=NEW.contact_id AND state='active';
  UPDATE followup_jobs SET stopped_lease_token=lease_token,status='stopped',lease_token=NULL,lease_expires_at=NULL,last_outcome='stopped' WHERE lead_id IN (SELECT lead_id FROM followup_enrollments WHERE contact_id=NEW.contact_id) AND status IN ('pending','leased');
END;
-- step 10
CREATE TRIGGER followup_terminal AFTER UPDATE OF status ON followup_jobs
WHEN NEW.status IN ('done','dead','stopped') BEGIN
  UPDATE followup_enrollments SET state=CASE WHEN EXISTS(SELECT 1 FROM followup_jobs WHERE lead_id=NEW.lead_id AND status='dead') THEN 'failed' ELSE 'complete' END
  WHERE lead_id=NEW.lead_id AND state='active' AND NOT EXISTS(SELECT 1 FROM followup_jobs WHERE lead_id=NEW.lead_id AND status IN ('pending','leased'));
END;
-- step 11
CREATE TRIGGER followup_lead_closed AFTER UPDATE OF status ON leads WHEN NEW.status IN ('closed','cancelled') AND OLD.status<>NEW.status BEGIN
  INSERT INTO followup_stop_events(event_key,contact_id,reason,source,occurred_at,registered_at,fingerprint)
  VALUES('local:'||NEW.id||':'||NEW.status,NEW.contact_id,CASE WHEN NEW.status='cancelled' THEN 'rejected' ELSE 'closed' END,'local_state',strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'),'local:'||NEW.id||':'||NEW.status) ON CONFLICT(event_key) DO NOTHING;
END;
-- step 12
CREATE TRIGGER followup_consent_revoked AFTER UPDATE OF marketing ON lead_consent WHEN OLD.marketing=1 AND NEW.marketing=0 BEGIN
  INSERT INTO followup_stop_events(event_key,contact_id,reason,source,occurred_at,registered_at,fingerprint)
  SELECT 'local:'||id||':consent_revoked',contact_id,'optout','local_state',strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'),'local:'||id||':consent_revoked' FROM leads WHERE id=NEW.lead_id
  ON CONFLICT(event_key) DO NOTHING;
END;
-- step 13
CREATE TRIGGER followup_new_nonrenewal AFTER INSERT ON leads WHEN json_extract(NEW.payload_json,'$.marketingConsent')=0 AND EXISTS(SELECT 1 FROM followup_enrollments WHERE contact_id=NEW.contact_id AND state='active') BEGIN
  INSERT INTO followup_stop_events(event_key,contact_id,reason,source,occurred_at,registered_at,fingerprint)
  VALUES('local:'||NEW.id||':consent_not_renewed',NEW.contact_id,'consent_not_renewed','local_state',NEW.created_at,NEW.created_at,'local:'||NEW.id||':consent_not_renewed') ON CONFLICT(event_key) DO NOTHING;
END;
