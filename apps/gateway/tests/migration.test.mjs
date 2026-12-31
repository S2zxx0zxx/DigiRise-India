import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const migration=name=>readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8');
const now='2026-12-31T00:00:00.000Z';
const lead='e50cf8ed-213f-4e36-a1dd-60dc17bf0001';
function seed(){
  const db=new DatabaseSync(':memory:');
  db.exec(migration('0001_intake.sql'));db.exec(migration('0002_provider_attempt.sql'));
  db.prepare('INSERT INTO contacts VALUES (?,?,?,?,?)').run('contact','email-key','test@example.invalid','Synthetic',now);
  db.prepare("INSERT INTO leads(id,public_reference,contact_id,kind,request_key,request_fingerprint,turnstile_key,payload_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)").run(lead,'DR-'+lead,'contact','project','req-key','fingerprint','token-key',JSON.stringify({noticeVersion:'DR-LEADS-001',marketingConsent:false}),now);
  db.prepare("UPDATE integration_outbox SET status='leased',attempt_count=2,lease_token='lease',lease_expires_at=123456,last_outcome='quota' WHERE destination='sheets'").run();
  db.prepare("UPDATE integration_outbox SET status='done',attempt_count=1,first_attempt_at=123,request_fingerprint='bound-fingerprint',completed_at=456,provider_reference='provider-ack',last_outcome='acknowledged' WHERE destination='customer_ack'").run();
  db.prepare("UPDATE integration_outbox SET status='dead',attempt_count=8,last_outcome='manual_review' WHERE destination='founder_alert'").run();
  return db;
}
test('migration preserves every populated row, audit/consent/contact counts, lease, retry, provider ack and request fence; adds exactly one portal job',()=>{
  const db=seed();const previous=db.prepare('SELECT * FROM integration_outbox ORDER BY id').all();
  db.exec('BEGIN');db.exec(migration('0003_portal_projection.sql'));db.exec('COMMIT');
  assert.deepEqual(db.prepare("SELECT * FROM integration_outbox WHERE destination!='portal' ORDER BY id").all(),previous);
  assert.deepEqual({...db.prepare("SELECT id,lead_id,entity_version,status,attempt_count FROM integration_outbox WHERE destination='portal'").get()},{id:lead+':1:portal',lead_id:lead,entity_version:1,status:'pending',attempt_count:0});
  for(const table of ['contacts','leads','lead_consent','lead_audit'])assert.equal(db.prepare('SELECT COUNT(*) AS n FROM '+table).get().n,1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='index' AND name IN ('outbox_due','outbox_lease')").get().n,2);
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
});
test('migration failure rolls back old table and trigger intact',()=>{
  const db=seed();const original=db.prepare('SELECT * FROM integration_outbox ORDER BY id').all();
  db.exec('BEGIN');
  assert.throws(()=>db.exec(migration('0003_portal_projection.sql').replace('-- step 7','SELECT * FROM nonexistent_migration_guard;\n-- step 7')));
  db.exec('ROLLBACK');assert.deepEqual(db.prepare('SELECT * FROM integration_outbox ORDER BY id').all(),original);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='trigger' AND name='accept_lead'").get().n,1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name='integration_outbox_v3'").get().n,0);
});
