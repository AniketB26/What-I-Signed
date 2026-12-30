CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  google_id TEXT UNIQUE,
  plan TEXT NOT NULL DEFAULT 'free',
  doc_count INTEGER NOT NULL DEFAULT 0,
  alert_email INTEGER NOT NULL DEFAULT 1,
  alert_days_before INTEGER NOT NULL DEFAULT 14,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_public_id TEXT NOT NULL,
  file_type TEXT NOT NULL,
  mime_type TEXT,
  file_size INTEGER,
  status TEXT NOT NULL DEFAULT 'queued',
  processing_progress INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  raw_text_hash TEXT,
  doc_type TEXT,
  summary TEXT,
  page_count INTEGER,
  extracted_clauses_json TEXT,
  chunk_count INTEGER,
  processed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS documents_user_status_idx
  ON documents (user_id, status);
CREATE INDEX IF NOT EXISTS documents_user_doc_type_idx
  ON documents (user_id, doc_type);
CREATE INDEX IF NOT EXISTS documents_user_created_idx
  ON documents (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS documents_raw_text_hash_idx
  ON documents (raw_text_hash);

CREATE TABLE IF NOT EXISTS chunks (
  id TEXT PRIMARY KEY NOT NULL,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  pinecone_id TEXT NOT NULL,
  doc_name TEXT,
  doc_type TEXT,
  page_number INTEGER,
  chunk_index INTEGER,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS chunks_document_idx
  ON chunks (document_id);
CREATE INDEX IF NOT EXISTS chunks_user_document_idx
  ON chunks (user_id, document_id);
CREATE INDEX IF NOT EXISTS chunks_user_doc_type_idx
  ON chunks (user_id, doc_type);
CREATE INDEX IF NOT EXISTS chunks_user_pinecone_idx
  ON chunks (user_id, pinecone_id);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  due_date TEXT,
  fired INTEGER NOT NULL DEFAULT 0,
  dismissed INTEGER NOT NULL DEFAULT 0,
  snoozed_until TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS alerts_user_fired_dismissed_idx
  ON alerts (user_id, fired, dismissed);
CREATE INDEX IF NOT EXISTS alerts_due_date_fired_idx
  ON alerts (due_date, fired);
CREATE INDEX IF NOT EXISTS alerts_document_idx
  ON alerts (document_id);
