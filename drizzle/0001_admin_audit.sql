CREATE TABLE IF NOT EXISTS admin_audit (
 id TEXT PRIMARY KEY NOT NULL,
 actor TEXT NOT NULL,
 target TEXT NOT NULL,
 action TEXT NOT NULL,
 reason TEXT NOT NULL,
 before_state TEXT NOT NULL,
 after_state TEXT NOT NULL,
 listing_changes TEXT NOT NULL,
 target_version INTEGER NOT NULL,
 created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_audit_created ON admin_audit(created);
CREATE INDEX IF NOT EXISTS admin_audit_target ON admin_audit(target,created);
