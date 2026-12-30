import { getDb, generateId } from '../config/db.js';

const PROCESSING_STATUSES = ['queued', 'extracting', 'chunking', 'embedding', 'analyzing'];

const toIsoOrNull = (value) => {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
};

const hydrateDocument = (row) => {
  if (!row) return null;

  let extractedClauses;
  if (row.extracted_clauses_json) {
    try {
      extractedClauses = JSON.parse(row.extracted_clauses_json);
    } catch {
      extractedClauses = undefined;
    }
  }

  return {
    _id: row.id,
    userId: row.user_id,
    originalName: row.original_name,
    fileUrl: row.file_url,
    filePublicId: row.file_public_id,
    fileType: row.file_type,
    ...(row.mime_type != null ? { mimeType: row.mime_type } : {}),
    ...(row.file_size != null ? { fileSize: Number(row.file_size) } : {}),
    status: row.status,
    processingProgress: Number(row.processing_progress ?? 0),
    ...(row.error_message != null ? { errorMessage: row.error_message } : {}),
    ...(row.raw_text_hash != null ? { rawTextHash: row.raw_text_hash } : {}),
    ...(row.doc_type != null ? { docType: row.doc_type } : {}),
    ...(row.summary != null ? { summary: row.summary } : {}),
    ...(row.page_count != null ? { pageCount: Number(row.page_count) } : {}),
    ...(extractedClauses !== undefined ? { extractedClauses } : {}),
    ...(row.chunk_count != null ? { chunkCount: Number(row.chunk_count) } : {}),
    ...(row.processed_at != null ? { processedAt: row.processed_at } : {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const escapeLike = (value) => value.replace(/[\\%_]/g, '\\$&');

const buildListWhere = ({ userId, docType, status, search }) => {
  const clauses = ['user_id = ?'];
  const args = [String(userId)];

  if (docType) {
    clauses.push('doc_type = ?');
    args.push(String(docType));
  }

  if (status === 'processing') {
    clauses.push(`status IN (${PROCESSING_STATUSES.map(() => '?').join(', ')})`);
    args.push(...PROCESSING_STATUSES);
  } else if (status) {
    clauses.push('status = ?');
    args.push(String(status));
  }

  if (typeof search === 'string' && search.trim()) {
    const pattern = `%${escapeLike(search.trim().slice(0, 120))}%`;
    clauses.push("LOWER(original_name) LIKE LOWER(?) ESCAPE '\\'");
    args.push(pattern);
  }

  return { whereSql: clauses.join(' AND '), args };
};

const UPDATABLE_COLUMNS = {
  originalName: (v) => ['original_name', v],
  fileUrl: (v) => ['file_url', v],
  filePublicId: (v) => ['file_public_id', v],
  fileType: (v) => ['file_type', v],
  mimeType: (v) => ['mime_type', v ?? null],
  fileSize: (v) => ['file_size', v ?? null],
  status: (v) => ['status', v],
  processingProgress: (v) => ['processing_progress', Number(v ?? 0)],
  errorMessage: (v) => ['error_message', v ?? null],
  rawTextHash: (v) => ['raw_text_hash', v ?? null],
  docType: (v) => ['doc_type', v ?? null],
  summary: (v) => ['summary', v ?? null],
  pageCount: (v) => ['page_count', v != null ? Number(v) : null],
  extractedClauses: (v) => ['extracted_clauses_json', v != null ? JSON.stringify(v) : null],
  chunkCount: (v) => ['chunk_count', v != null ? Number(v) : null],
  processedAt: (v) => ['processed_at', toIsoOrNull(v)],
};

const Document = {
  async create(data) {
    const db = await getDb();
    const id = generateId();
    const now = new Date().toISOString();

    await db.execute({
      sql: `INSERT INTO documents (
        id, user_id, original_name, file_url, file_public_id, file_type,
        mime_type, file_size, status, processing_progress, error_message,
        raw_text_hash, doc_type, summary, page_count, extracted_clauses_json,
        chunk_count, processed_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        String(data.userId),
        data.originalName,
        data.fileUrl,
        data.filePublicId,
        data.fileType,
        data.mimeType ?? null,
        data.fileSize != null ? Number(data.fileSize) : null,
        data.status || 'queued',
        Number(data.processingProgress ?? 0),
        data.errorMessage ?? null,
        data.rawTextHash ?? null,
        data.docType ?? null,
        data.summary ?? null,
        data.pageCount != null ? Number(data.pageCount) : null,
        data.extractedClauses != null ? JSON.stringify(data.extractedClauses) : null,
        data.chunkCount != null ? Number(data.chunkCount) : null,
        toIsoOrNull(data.processedAt),
        now,
        now,
      ],
    });

    return this.findById(id);
  },

  async findById(id) {
    if (!id) return null;
    const db = await getDb();
    const result = await db.execute({
      sql: 'SELECT * FROM documents WHERE id = ? LIMIT 1',
      args: [String(id)],
    });
    return hydrateDocument(result.rows[0]);
  },

  async findOne({ _id, id, userId } = {}) {
    const docId = _id ?? id;
    if (!docId || !userId) return null;
    const db = await getDb();
    const result = await db.execute({
      sql: 'SELECT * FROM documents WHERE id = ? AND user_id = ? LIMIT 1',
      args: [String(docId), String(userId)],
    });
    return hydrateDocument(result.rows[0]);
  },

  async list({ userId, docType, status, search, page = 1, limit = 10 }) {
    const db = await getDb();
    const { whereSql, args } = buildListWhere({ userId, docType, status, search });
    const offset = (page - 1) * limit;

    const [rowsResult, countResult] = await Promise.all([
      db.execute({
        sql: `SELECT * FROM documents WHERE ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
        args: [...args, limit, offset],
      }),
      db.execute({
        sql: `SELECT COUNT(*) AS total FROM documents WHERE ${whereSql}`,
        args,
      }),
    ]);

    return {
      documents: rowsResult.rows.map(hydrateDocument),
      total: Number(countResult.rows[0]?.total ?? 0),
    };
  },

  async findByIdAndUpdate(id, updates = {}) {
    if (!id) return null;
    const db = await getDb();
    const sets = [];
    const args = [];

    for (const [key, value] of Object.entries(updates)) {
      const mapper = UPDATABLE_COLUMNS[key];
      if (!mapper) continue;
      const [column, serialized] = mapper(value);
      sets.push(`${column} = ?`);
      args.push(serialized);
    }

    if (sets.length === 0) return this.findById(id);

    sets.push('updated_at = ?');
    args.push(new Date().toISOString(), String(id));

    await db.execute({
      sql: `UPDATE documents SET ${sets.join(', ')} WHERE id = ?`,
      args,
    });

    return this.findById(id);
  },

  async findByIdAndDelete(id) {
    if (!id) return null;
    const existing = await this.findById(id);
    if (!existing) return null;
    const db = await getDb();
    await db.execute({
      sql: 'DELETE FROM documents WHERE id = ?',
      args: [String(id)],
    });
    return existing;
  },

  async countByUser(userId) {
    const db = await getDb();
    const result = await db.execute({
      sql: 'SELECT COUNT(*) AS total FROM documents WHERE user_id = ?',
      args: [String(userId)],
    });
    return Number(result.rows[0]?.total ?? 0);
  },

  async countByDocType(userId) {
    const db = await getDb();
    const result = await db.execute({
      sql: 'SELECT doc_type, COUNT(*) AS count FROM documents WHERE user_id = ? GROUP BY doc_type',
      args: [String(userId)],
    });
    const map = {};
    for (const row of result.rows) {
      map[row.doc_type || 'unclassified'] = Number(row.count ?? 0);
    }
    return map;
  },

  async failStaleProcessing(userId, maxAgeMs = 5 * 60 * 1000) {
    if (!userId) return 0;
    const db = await getDb();
    const now = new Date();
    const cutoffIso = new Date(now.getTime() - maxAgeMs).toISOString();
    const placeholders = PROCESSING_STATUSES.map(() => '?').join(', ');

    const result = await db.execute({
      sql: `UPDATE documents
            SET status = 'failed',
                error_message = COALESCE(error_message, 'Document processing timed out. Please re-upload.'),
                updated_at = ?
            WHERE user_id = ?
              AND status IN (${placeholders})
              AND updated_at < ?`,
      args: [now.toISOString(), String(userId), ...PROCESSING_STATUSES, cutoffIso],
    });
    return Number(result.rowsAffected ?? 0);
  },
};

export default Document;
