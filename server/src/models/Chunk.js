import { getDb, generateId } from '../config/db.js';

const hydrateChunk = (row) => ({
  _id: row.id,
  documentId: row.document_id,
  userId: row.user_id,
  text: row.text,
  pineconeId: row.pinecone_id,
  metadata: {
    ...(row.doc_name != null ? { docName: row.doc_name } : {}),
    ...(row.doc_type != null ? { docType: row.doc_type } : {}),
    ...(row.page_number != null ? { pageNumber: Number(row.page_number) } : {}),
    ...(row.chunk_index != null ? { chunkIndex: Number(row.chunk_index) } : {}),
  },
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const runFind = async (filter = {}) => {
  const db = await getDb();
  const clauses = [];
  const args = [];

  if (filter.userId !== undefined) {
    clauses.push('user_id = ?');
    args.push(String(filter.userId));
  }
  if (filter.documentId !== undefined) {
    clauses.push('document_id = ?');
    args.push(String(filter.documentId));
  }
  if (filter['metadata.docType'] !== undefined) {
    clauses.push('doc_type = ?');
    args.push(String(filter['metadata.docType']));
  }
  if (filter.pineconeId !== undefined) {
    if (filter.pineconeId && Array.isArray(filter.pineconeId.$in)) {
      const ids = filter.pineconeId.$in.map(String);
      if (ids.length === 0) return [];
      clauses.push(`pinecone_id IN (${ids.map(() => '?').join(', ')})`);
      args.push(...ids);
    } else {
      clauses.push('pinecone_id = ?');
      args.push(String(filter.pineconeId));
    }
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const result = await db.execute({
    sql: `SELECT * FROM chunks ${whereSql} ORDER BY chunk_index ASC`,
    args,
  });

  return result.rows.map(hydrateChunk);
};

const Chunk = {
  find(filter = {}) {
    const query = {
      lean() {
        return runFind(filter);
      },
      then(resolve, reject) {
        return runFind(filter).then(resolve, reject);
      },
      catch(reject) {
        return runFind(filter).catch(reject);
      },
      finally(cb) {
        return runFind(filter).finally(cb);
      },
    };
    return query;
  },

  async insertMany(docs = []) {
    if (!docs.length) return [];
    const db = await getDb();
    const now = new Date().toISOString();

    const statements = docs.map((doc) => {
      const id = generateId();
      return {
        sql: `INSERT INTO chunks (
          id, document_id, user_id, text, pinecone_id,
          doc_name, doc_type, page_number, chunk_index, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          id,
          String(doc.documentId),
          String(doc.userId),
          doc.text,
          doc.pineconeId,
          doc.metadata?.docName ?? null,
          doc.metadata?.docType ?? null,
          doc.metadata?.pageNumber != null ? Number(doc.metadata.pageNumber) : null,
          doc.metadata?.chunkIndex != null ? Number(doc.metadata.chunkIndex) : null,
          now,
          now,
        ],
      };
    });

    await db.batch(statements, 'write');
    return docs;
  },

  async deleteMany({ documentId, userId } = {}) {
    const db = await getDb();
    const clauses = [];
    const args = [];
    if (documentId !== undefined) {
      clauses.push('document_id = ?');
      args.push(String(documentId));
    }
    if (userId !== undefined) {
      clauses.push('user_id = ?');
      args.push(String(userId));
    }
    if (clauses.length === 0) return { deletedCount: 0 };

    const result = await db.execute({
      sql: `DELETE FROM chunks WHERE ${clauses.join(' AND ')}`,
      args,
    });
    return { deletedCount: Number(result.rowsAffected ?? 0) };
  },
};

export default Chunk;
