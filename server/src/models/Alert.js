import { getDb, generateId } from '../config/db.js';

const toIsoOrNull = (value) => {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
};

const hydrateAlert = (row, { populateDocument = false, populateUser = false } = {}) => {
  if (!row) return null;

  const documentField =
    populateDocument && row.doc_original_name != null
      ? {
          _id: row.document_id,
          originalName: row.doc_original_name,
          ...(row.doc_type != null ? { docType: row.doc_type } : {}),
        }
      : row.document_id;

  const userField =
    populateUser && row.user_name != null
      ? {
          _id: row.user_id,
          name: row.user_name,
          email: row.user_email,
          preferences: {
            alertEmail: Boolean(row.user_alert_email),
            alertDaysBefore: Number(row.user_alert_days_before ?? 14),
          },
        }
      : row.user_id;

  return {
    _id: row.id,
    userId: userField,
    documentId: documentField,
    alertType: row.alert_type,
    message: row.message,
    severity: row.severity || 'info',
    ...(row.due_date != null ? { dueDate: row.due_date } : {}),
    fired: Boolean(row.fired),
    dismissed: Boolean(row.dismissed),
    ...(row.snoozed_until != null ? { snoozedUntil: row.snoozed_until } : {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const Alert = {
  async insertMany(alerts = []) {
    if (!alerts.length) return [];
    const db = await getDb();
    const now = new Date().toISOString();

    const statements = alerts.map((alert) => {
      const id = generateId();
      return {
        sql: `INSERT INTO alerts (
          id, user_id, document_id, alert_type, message, severity,
          due_date, fired, dismissed, snoozed_until, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          id,
          String(alert.userId),
          String(alert.documentId),
          alert.alertType,
          alert.message,
          alert.severity || 'info',
          toIsoOrNull(alert.dueDate),
          alert.fired ? 1 : 0,
          alert.dismissed ? 1 : 0,
          toIsoOrNull(alert.snoozedUntil),
          now,
          now,
        ],
      };
    });

    await db.batch(statements, 'write');
    return alerts;
  },

  async listByUser({ userId, alertType, severity, dismissed }) {
    const db = await getDb();
    const clauses = ['a.user_id = ?'];
    const args = [String(userId)];

    if (alertType) {
      clauses.push('a.alert_type = ?');
      args.push(String(alertType));
    }
    if (severity) {
      clauses.push('a.severity = ?');
      args.push(String(severity));
    }
    if (dismissed !== undefined) {
      clauses.push('a.dismissed = ?');
      args.push(dismissed ? 1 : 0);
    }

    const result = await db.execute({
      sql: `SELECT a.*, d.original_name AS doc_original_name, d.doc_type AS doc_type
            FROM alerts a
            LEFT JOIN documents d ON d.id = a.document_id
            WHERE ${clauses.join(' AND ')}
            ORDER BY CASE WHEN a.due_date IS NULL THEN 1 ELSE 0 END, a.due_date ASC`,
      args,
    });

    return result.rows.map((row) => hydrateAlert(row, { populateDocument: true }));
  },

  async findOneAndUpdate({ _id, id, userId }, updates = {}) {
    const alertId = _id ?? id;
    if (!alertId || !userId) return null;
    const db = await getDb();

    const sets = [];
    const args = [];
    if (updates.dismissed !== undefined) {
      sets.push('dismissed = ?');
      args.push(updates.dismissed ? 1 : 0);
    }
    if (updates.fired !== undefined) {
      sets.push('fired = ?');
      args.push(updates.fired ? 1 : 0);
    }
    if (updates.snoozedUntil !== undefined) {
      sets.push('snoozed_until = ?');
      args.push(toIsoOrNull(updates.snoozedUntil));
    }

    if (sets.length > 0) {
      sets.push('updated_at = ?');
      args.push(new Date().toISOString(), String(alertId), String(userId));
      await db.execute({
        sql: `UPDATE alerts SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`,
        args,
      });
    }

    const result = await db.execute({
      sql: 'SELECT * FROM alerts WHERE id = ? AND user_id = ? LIMIT 1',
      args: [String(alertId), String(userId)],
    });
    return hydrateAlert(result.rows[0]);
  },

  async findByIdAndUpdate(id, updates = {}) {
    if (!id) return null;
    const db = await getDb();

    const sets = [];
    const args = [];
    if (updates.fired !== undefined) {
      sets.push('fired = ?');
      args.push(updates.fired ? 1 : 0);
    }
    if (updates.dismissed !== undefined) {
      sets.push('dismissed = ?');
      args.push(updates.dismissed ? 1 : 0);
    }
    if (updates.snoozedUntil !== undefined) {
      sets.push('snoozed_until = ?');
      args.push(toIsoOrNull(updates.snoozedUntil));
    }

    if (sets.length > 0) {
      sets.push('updated_at = ?');
      args.push(new Date().toISOString(), String(id));
      await db.execute({
        sql: `UPDATE alerts SET ${sets.join(', ')} WHERE id = ?`,
        args,
      });
    }

    const result = await db.execute({
      sql: 'SELECT * FROM alerts WHERE id = ? LIMIT 1',
      args: [String(id)],
    });
    return hydrateAlert(result.rows[0]);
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
      sql: `DELETE FROM alerts WHERE ${clauses.join(' AND ')}`,
      args,
    });
    return { deletedCount: Number(result.rowsAffected ?? 0) };
  },

  async countActive(userId) {
    const db = await getDb();
    const result = await db.execute({
      sql: 'SELECT COUNT(*) AS total FROM alerts WHERE user_id = ? AND fired = 0 AND dismissed = 0',
      args: [String(userId)],
    });
    return Number(result.rows[0]?.total ?? 0);
  },

  async findDueAlerts(now, until) {
    const db = await getDb();
    const nowIso = toIsoOrNull(now);
    const untilIso = toIsoOrNull(until);

    const result = await db.execute({
      sql: `SELECT
              a.*,
              u.name AS user_name,
              u.email AS user_email,
              u.alert_email AS user_alert_email,
              u.alert_days_before AS user_alert_days_before,
              d.original_name AS doc_original_name,
              d.doc_type AS doc_type
            FROM alerts a
            LEFT JOIN users u ON u.id = a.user_id
            LEFT JOIN documents d ON d.id = a.document_id
            WHERE a.fired = 0
              AND a.dismissed = 0
              AND a.due_date IS NOT NULL
              AND a.due_date >= ?
              AND a.due_date <= ?
              AND (a.snoozed_until IS NULL OR a.snoozed_until <= ?)`,
      args: [nowIso, untilIso, nowIso],
    });

    return result.rows.map((row) =>
      hydrateAlert(row, { populateDocument: true, populateUser: true })
    );
  },
};

export default Alert;
