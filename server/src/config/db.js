import crypto from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import logger from '../utils/logger.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATION_PATH = join(__dirname, '..', 'db', 'migration.sql');
const DEFAULT_LOCAL_DB_PATH = resolve(__dirname, '..', '..', 'data', 'whatisigned.db');

let clientInstance = null;
let initPromise = null;

export const generateId = () => crypto.randomBytes(12).toString('hex');

export const usesTurso = () =>
  Boolean(process.env.VERCEL || process.env.TURSO_DATABASE_URL || process.env.TURSO_AUTH_TOKEN);

const createDatabaseClient = async () => {
  if (usesTurso()) {
    const url = process.env.TURSO_DATABASE_URL?.trim();
    const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
    if (!url || !authToken) {
      throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN for hosted Turso storage.');
    }

    const { createClient } = await import('@libsql/client/web');
    const client = createClient({ url, authToken });
    const migrationSql = readFileSync(MIGRATION_PATH, 'utf8');
    await client.executeMultiple(migrationSql);
    logger.info('Turso database connected');
    return client;
  }

  const configuredPath = process.env.DATABASE_PATH?.trim();
  const isMemory = configuredPath === ':memory:';
  const dbPath = isMemory ? ':memory:' : resolve(configuredPath || DEFAULT_LOCAL_DB_PATH);

  if (!isMemory) {
    mkdirSync(dirname(dbPath), { recursive: true, mode: 0o700 });
  }

  const { createClient } = await import('@libsql/client');
  const client = createClient({
    url: isMemory ? ':memory:' : pathToFileURL(dbPath).href,
  });

  await client.execute('PRAGMA foreign_keys = ON');
  if (!isMemory) {
    await client.execute('PRAGMA journal_mode = WAL');
  }

  const migrationSql = readFileSync(MIGRATION_PATH, 'utf8');
  await client.executeMultiple(migrationSql);
  logger.info(`Local SQLite/libSQL database connected: ${dbPath}`);
  return client;
};

/**
 * Return the initialized libSQL client (Turso in hosted environments, local SQLite in dev/tests).
 * @returns {Promise<import('@libsql/client').Client>}
 */
export const getDb = async () => {
  if (clientInstance) return clientInstance;
  if (!initPromise) {
    initPromise = createDatabaseClient()
      .then((client) => {
        clientInstance = client;
        return client;
      })
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  return initPromise;
};

/**
 * Eagerly connect and run schema migrations (used on local server startup).
 */
export const connectDB = async () => {
  await getDb();
};

/**
 * Close the database client and clear cached state (graceful shutdown / tests).
 */
export const closeDB = async () => {
  const client = clientInstance;
  clientInstance = null;
  initPromise = null;
  if (client && typeof client.close === 'function') {
    await client.close();
  }
};

export default connectDB;
