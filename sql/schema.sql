-- Esquema inicial para una réplica NUEVA. Derivado de las consultas de worker v2.5.
-- No ejecutar sobre la base original sin verificar su esquema y respaldo.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS sessions (
 contact_hash TEXT PRIMARY KEY, area TEXT, paused_until INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS processed (msg_hash TEXT PRIMARY KEY, received_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS quotas (month TEXT PRIMARY KEY, sent INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS human_threads (
 id TEXT PRIMARY KEY, contact_hash TEXT NOT NULL UNIQUE, phone_enc TEXT NOT NULL,
 created_at INTEGER NOT NULL, last_inbound INTEGER NOT NULL, expires_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL, pending INTEGER NOT NULL DEFAULT 1,
 lock_until INTEGER NOT NULL DEFAULT 0, lock_id TEXT
);
CREATE TABLE IF NOT EXISTS human_messages (
 id TEXT PRIMARY KEY, thread_id TEXT NOT NULL REFERENCES human_threads(id) ON DELETE CASCADE,
 direction TEXT NOT NULL, body_enc TEXT NOT NULL, at INTEGER NOT NULL, status TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS human_auth_sessions (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS human_login_limits (bucket_hash TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS human_push_device (
 slot INTEGER PRIMARY KEY CHECK(slot=1), owner_hash TEXT NOT NULL, endpoint_hash TEXT NOT NULL,
 subscription_enc TEXT NOT NULL, expires_at INTEGER NOT NULL, last_request INTEGER NOT NULL DEFAULT 0,
 last_message INTEGER NOT NULL DEFAULT 0, last_test INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS report_daily (
 day TEXT NOT NULL, metric TEXT NOT NULL, category TEXT NOT NULL DEFAULT '', total INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(day,metric,category)
);
CREATE INDEX IF NOT EXISTS idx_sessions_updated ON sessions(updated_at);
CREATE INDEX IF NOT EXISTS idx_processed_received ON processed(received_at);
CREATE INDEX IF NOT EXISTS idx_human_threads_exp ON human_threads(expires_at);
CREATE INDEX IF NOT EXISTS idx_human_thread_messages ON human_messages(thread_id,at);
CREATE INDEX IF NOT EXISTS idx_human_auth_exp ON human_auth_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_human_login_exp ON human_login_limits(expires_at);
