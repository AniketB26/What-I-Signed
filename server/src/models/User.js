import bcrypt from 'bcryptjs';
import { getDb, generateId } from '../config/db.js';

const hydrateUser = (row, { includePassword = true } = {}) => {
  if (!row) return null;

  const user = {
    _id: row.id,
    id: row.id,
    name: row.name,
    email: row.email,
    ...(includePassword ? { passwordHash: row.password_hash ?? undefined } : {}),
    ...(row.google_id ? { googleId: row.google_id } : {}),
    plan: row.plan || 'free',
    docCount: Number(row.doc_count ?? 0),
    preferences: {
      alertEmail: Boolean(row.alert_email),
      alertDaysBefore: Number(row.alert_days_before ?? 14),
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  Object.defineProperty(user, 'comparePassword', {
    enumerable: false,
    value: async (candidatePassword) => {
      if (!row.password_hash) return false;
      return bcrypt.compare(candidatePassword, row.password_hash);
    },
  });

  return user;
};

const makeUserQuery = (executor) => {
  let includePassword = true;
  const query = {
    select(fields) {
      if (typeof fields === 'string' && fields.includes('-passwordHash')) {
        includePassword = false;
      }
      return query;
    },
    then(resolve, reject) {
      return executor({ includePassword }).then(resolve, reject);
    },
    catch(reject) {
      return executor({ includePassword }).catch(reject);
    },
    finally(cb) {
      return executor({ includePassword }).finally(cb);
    },
  };
  return query;
};

const User = {
  findOne(filter = {}) {
    return makeUserQuery(async ({ includePassword }) => {
      const db = await getDb();
      if (filter.email !== undefined) {
        const normalized = String(filter.email).trim().toLowerCase();
        const result = await db.execute({
          sql: 'SELECT * FROM users WHERE email = ? LIMIT 1',
          args: [normalized],
        });
        return hydrateUser(result.rows[0], { includePassword });
      }
      if (filter._id !== undefined || filter.id !== undefined) {
        const id = String(filter._id ?? filter.id);
        const result = await db.execute({
          sql: 'SELECT * FROM users WHERE id = ? LIMIT 1',
          args: [id],
        });
        return hydrateUser(result.rows[0], { includePassword });
      }
      return null;
    });
  },

  findById(id) {
    return makeUserQuery(async ({ includePassword }) => {
      if (!id) return null;
      const db = await getDb();
      const result = await db.execute({
        sql: 'SELECT * FROM users WHERE id = ? LIMIT 1',
        args: [String(id)],
      });
      return hydrateUser(result.rows[0], { includePassword });
    });
  },

  async create({ name, email, passwordHash = null, googleId = null, plan = 'free', preferences = {} }) {
    const db = await getDb();
    const id = generateId();
    const now = new Date().toISOString();
    const normalizedEmail = String(email).trim().toLowerCase();
    const trimmedName = String(name).trim();
    const alertEmail = preferences.alertEmail === false ? 0 : 1;
    const alertDaysBefore = Number.isFinite(preferences.alertDaysBefore)
      ? preferences.alertDaysBefore
      : 14;

    await db.execute({
      sql: `INSERT INTO users (
        id, name, email, password_hash, google_id, plan, doc_count,
        alert_email, alert_days_before, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
      args: [
        id,
        trimmedName,
        normalizedEmail,
        passwordHash,
        googleId,
        plan,
        alertEmail,
        alertDaysBefore,
        now,
        now,
      ],
    });

    const result = await db.execute({
      sql: 'SELECT * FROM users WHERE id = ? LIMIT 1',
      args: [id],
    });
    return hydrateUser(result.rows[0]);
  },

  async findByIdAndUpdate(id, update = {}) {
    if (!id) return null;
    const db = await getDb();
    const now = new Date().toISOString();

    if (update.$inc && typeof update.$inc.docCount === 'number') {
      await db.execute({
        sql: 'UPDATE users SET doc_count = MAX(0, doc_count + ?), updated_at = ? WHERE id = ?',
        args: [update.$inc.docCount, now, String(id)],
      });
    }

    const result = await db.execute({
      sql: 'SELECT * FROM users WHERE id = ? LIMIT 1',
      args: [String(id)],
    });
    return hydrateUser(result.rows[0]);
  },
};

export default User;
