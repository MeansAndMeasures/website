CREATE TABLE IF NOT EXISTS documents (slug TEXT PRIMARY KEY,title TEXT NOT NULL,draft_revision TEXT,published_revision TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS document_revisions (id TEXT PRIMARY KEY,slug TEXT NOT NULL REFERENCES documents(slug),content TEXT NOT NULL CHECK(json_valid(content)),actor TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_document_revisions_slug ON document_revisions(slug,created_at DESC);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY,value TEXT NOT NULL);
INSERT OR IGNORE INTO settings VALUES ('maintenance','true');
CREATE TABLE IF NOT EXISTS review_state (kind TEXT NOT NULL CHECK(kind IN ('intake','suggestion')),record_id INTEGER NOT NULL,status TEXT NOT NULL CHECK(status IN ('new','reviewed','resolved')),updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(kind,record_id));
CREATE TABLE IF NOT EXISTS audit_events (id INTEGER PRIMARY KEY AUTOINCREMENT,occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,actor TEXT NOT NULL,action TEXT NOT NULL,object_id TEXT NOT NULL,detail TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS administrators (email TEXT PRIMARY KEY,role TEXT NOT NULL CHECK(role IN ('owner')),enabled INTEGER NOT NULL CHECK(enabled IN (0,1)));
INSERT OR IGNORE INTO administrators VALUES ('brian@meansandmeasures.com','owner',1);
