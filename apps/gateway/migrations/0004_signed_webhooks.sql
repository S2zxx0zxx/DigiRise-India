-- Additive signed provider intake and confirmed meeting events. No raw webhook bodies.
-- step 1
ALTER TABLE leads ADD COLUMN intake_source TEXT NOT NULL DEFAULT 'native' CHECK(intake_source IN ('native','tally'));
-- step 2
DROP TRIGGER accept_lead;
-- step 3
CREATE TRIGGER accept_lead AFTER INSERT ON leads BEGIN
  INSERT INTO lead_consent VALUES (NEW.id,json_extract(NEW.payload_json,'$.noticeVersion'),json_extract(NEW.payload_json,'$.marketingConsent'),NEW.created_at);
  INSERT INTO lead_audit VALUES (NEW.id || ':accepted',NEW.id,'accepted',CASE NEW.intake_source WHEN 'tally' THEN 'tally_webhook' ELSE 'public_intake' END,NEW.created_at,NULL,'new');
  INSERT INTO integration_outbox (id,lead_id,entity_version,destination,next_retry_at) VALUES
    (NEW.id || ':1:hubspot',NEW.id,1,'hubspot',unixepoch(NEW.created_at)*1000),
    (NEW.id || ':1:sheets',NEW.id,1,'sheets',unixepoch(NEW.created_at)*1000),
    (NEW.id || ':1:founder_alert',NEW.id,1,'founder_alert',unixepoch(NEW.created_at)*1000),
    (NEW.id || ':1:customer_ack',NEW.id,1,'customer_ack',unixepoch(NEW.created_at)*1000),
    (NEW.id || ':1:portal',NEW.id,1,'portal',unixepoch(NEW.created_at)*1000);
END;
-- step 4
CREATE TABLE calendar_webhook_events (
  invitee_uri TEXT NOT NULL,
  event_kind TEXT NOT NULL CHECK(event_kind IN ('invitee.created','invitee.canceled')),
  event_uri TEXT NOT NULL,
  event_type_uri TEXT NOT NULL,
  contact_email_key TEXT NOT NULL,
  start_at TEXT NOT NULL,
  end_at TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  request_fingerprint TEXT NOT NULL,
  reschedule_old_uri TEXT,
  reschedule_new_uri TEXT,
  received_at TEXT NOT NULL,
  PRIMARY KEY(invitee_uri,event_kind),
  CHECK(start_at < end_at),
  CHECK((reschedule_old_uri IS NULL)=(reschedule_new_uri IS NULL))
);
-- step 5
CREATE INDEX calendar_email_key ON calendar_webhook_events(contact_email_key);
-- step 6
CREATE TABLE calendar_reschedule_links (
  old_invitee_uri TEXT NOT NULL UNIQUE,
  new_invitee_uri TEXT NOT NULL UNIQUE,
  PRIMARY KEY(old_invitee_uri,new_invitee_uri),
  CHECK(old_invitee_uri <> new_invitee_uri)
);
-- step 7
CREATE TRIGGER calendar_prevent_cycles BEFORE INSERT ON calendar_reschedule_links BEGIN
  SELECT CASE WHEN EXISTS (
    WITH RECURSIVE chain(uri,depth) AS (
      SELECT NEW.new_invitee_uri,0
      UNION ALL
      SELECT l.new_invitee_uri,chain.depth+1 FROM calendar_reschedule_links l JOIN chain ON l.old_invitee_uri=chain.uri WHERE chain.depth<128
    )
    SELECT 1 FROM chain WHERE uri=NEW.old_invitee_uri OR depth=128
  ) THEN RAISE(ABORT,'calendar link conflict') END;
END;
-- step 8
CREATE TRIGGER calendar_event_link_consistency BEFORE INSERT ON calendar_webhook_events BEGIN
  SELECT CASE WHEN
    (NEW.event_kind='invitee.created' AND EXISTS(SELECT 1 FROM calendar_reschedule_links l WHERE l.new_invitee_uri=NEW.invitee_uri AND (NEW.reschedule_old_uri IS NULL OR l.old_invitee_uri<>NEW.reschedule_old_uri)))
    OR (NEW.event_kind='invitee.canceled' AND EXISTS(SELECT 1 FROM calendar_reschedule_links l WHERE l.old_invitee_uri=NEW.invitee_uri AND (NEW.reschedule_new_uri IS NULL OR l.new_invitee_uri<>NEW.reschedule_new_uri)))
  THEN RAISE(ABORT,'calendar event link conflict') END;
END;
-- step 9
CREATE TRIGGER calendar_link_event_consistency BEFORE INSERT ON calendar_reschedule_links BEGIN
  SELECT CASE WHEN
    EXISTS(SELECT 1 FROM calendar_webhook_events e WHERE e.invitee_uri=NEW.old_invitee_uri AND e.event_kind='invitee.canceled' AND (e.reschedule_new_uri IS NULL OR e.reschedule_new_uri<>NEW.new_invitee_uri))
    OR EXISTS(SELECT 1 FROM calendar_webhook_events e WHERE e.invitee_uri=NEW.new_invitee_uri AND e.event_kind='invitee.created' AND (e.reschedule_old_uri IS NULL OR e.reschedule_old_uri<>NEW.old_invitee_uri))
  THEN RAISE(ABORT,'calendar link event conflict') END;
END;
-- step 10
CREATE VIEW calendar_bookings AS
SELECT e.invitee_uri,MAX(e.event_uri) AS event_uri,MAX(e.event_type_uri) AS event_type_uri,
  MAX(CASE WHEN event_kind='invitee.created' THEN start_at END) AS confirmed_start_at,
  MAX(CASE WHEN event_kind='invitee.created' THEN end_at END) AS confirmed_end_at,
  MAX(CASE WHEN event_kind='invitee.created' THEN contact_email_key END) AS contact_email_key,
  MAX(CASE WHEN event_kind='invitee.created' THEN occurred_at END) AS confirmed_at,
  MAX(CASE WHEN event_kind='invitee.canceled' THEN occurred_at END) AS cancelled_at,
  CASE WHEN EXISTS(SELECT 1 FROM calendar_reschedule_links l WHERE l.old_invitee_uri=e.invitee_uri) THEN 'rescheduled'
       WHEN MAX(CASE WHEN event_kind='invitee.canceled' THEN 1 ELSE 0 END)=1 THEN 'cancelled'
       ELSE 'confirmed' END AS status,
  (SELECT l.old_invitee_uri FROM calendar_reschedule_links l WHERE l.new_invitee_uri=e.invitee_uri) AS replaces_invitee,
  (SELECT l.new_invitee_uri FROM calendar_reschedule_links l WHERE l.old_invitee_uri=e.invitee_uri) AS replaced_by_invitee
FROM calendar_webhook_events e GROUP BY e.invitee_uri;
