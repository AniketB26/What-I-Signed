import assert from 'node:assert/strict';
import test from 'node:test';
import { closeDB, getDb, usesTurso } from '../src/config/db.js';
import User from '../src/models/User.js';
import Document from '../src/models/Document.js';
import Chunk from '../src/models/Chunk.js';
import Alert from '../src/models/Alert.js';
import app from '../src/app.js';
import vercelHandler from '../../api/index.js';

const startTestServer = async () => {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
};

test('Vercel API entrypoint exports the Express app', () => {
  assert.equal(vercelHandler, app);
});

test('usesTurso activates on VERCEL or TURSO_* env vars and fails clearly when credentials are missing', async (t) => {
  const saved = {
    VERCEL: process.env.VERCEL,
    TURSO_DATABASE_URL: process.env.TURSO_DATABASE_URL,
    TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN,
    DATABASE_PATH: process.env.DATABASE_PATH,
  };
  t.after(async () => {
    await closeDB();
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  await closeDB();
  delete process.env.VERCEL;
  delete process.env.TURSO_DATABASE_URL;
  delete process.env.TURSO_AUTH_TOKEN;
  assert.equal(usesTurso(), false);

  process.env.VERCEL = '1';
  assert.equal(usesTurso(), true);
  await assert.rejects(getDb(), /Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN/);
});

test('end-to-end auth, documents, chunks, alerts, dashboard, and cron work on local SQLite/libSQL', async (t) => {
  const saved = {
    VERCEL: process.env.VERCEL,
    TURSO_DATABASE_URL: process.env.TURSO_DATABASE_URL,
    TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN,
    DATABASE_PATH: process.env.DATABASE_PATH,
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
    CRON_SECRET: process.env.CRON_SECRET,
  };

  delete process.env.VERCEL;
  delete process.env.TURSO_DATABASE_URL;
  delete process.env.TURSO_AUTH_TOKEN;
  process.env.DATABASE_PATH = ':memory:';
  process.env.JWT_SECRET = 'test-access-secret-for-libsql-migration-1234567890';
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-for-libsql-migration-0987654321';
  process.env.CRON_SECRET = 'test-cron-secret';

  await closeDB();
  const srv = await startTestServer();

  t.after(async () => {
    await srv.close();
    await closeDB();
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  // 1. Health check reports sqlite mode
  const healthRes = await fetch(`${srv.baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.data.database, 'sqlite');

  // 2. Register, login, and refresh token flow
  const regRes = await fetch(`${srv.baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Ada Lovelace',
      email: 'Ada@Example.com',
      password: 'Password123!',
    }),
  });
  assert.equal(regRes.status, 201);
  const regJson = await regRes.json();
  const { accessToken, user } = regJson.data;
  assert.equal(user.email, 'ada@example.com');
  assert.ok(accessToken);

  const setCookie = regRes.headers.get('set-cookie');
  assert.ok(setCookie && setCookie.includes('refreshToken='));
  const refreshCookie = setCookie.split(';')[0];

  const loginRes = await fetch(`${srv.baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'ada@example.com', password: 'Password123!' }),
  });
  assert.equal(loginRes.status, 200);

  const refreshRes = await fetch(`${srv.baseUrl}/api/auth/refresh`, {
    method: 'POST',
    headers: { Cookie: refreshCookie },
  });
  assert.equal(refreshRes.status, 200);
  const refreshJson = await refreshRes.json();
  assert.equal(refreshJson.data.user.id, user.id);

  // 3. Create documents, chunks, and alerts directly via models and verify HTTP reads
  const doc = await Document.create({
    userId: user.id,
    originalName: 'Apartment Lease 2026.pdf',
    fileUrl: 'https://example.com/lease.pdf',
    filePublicId: 'wdis/test/lease',
    fileType: 'pdf',
    mimeType: 'application/pdf',
    fileSize: 4096,
    status: 'ready',
    processingProgress: 100,
    docType: 'rental',
    summary: '12-month residential lease.',
    extractedClauses: {
      parties: ['Ada Lovelace', 'Landlord LLC'],
      noticePeriod: '30 days',
      autoRenewal: true,
      penaltyClauses: ['Late fee $50'],
      redFlags: [{ clause: 'Auto-renewal', severity: 'high', explanation: 'Renews automatically' }],
    },
    chunkCount: 2,
    processedAt: new Date(),
  });
  await User.findByIdAndUpdate(user.id, { $inc: { docCount: 1 } });

  await Chunk.insertMany([
    {
      documentId: doc._id,
      userId: user.id,
      text: 'Section 14.2: Tenant must give 30 days written notice.',
      pineconeId: `${doc._id}-0`,
      metadata: { docName: doc.originalName, docType: 'rental', pageNumber: 1, chunkIndex: 0 },
    },
    {
      documentId: doc._id,
      userId: user.id,
      text: 'Monthly rent is $1,500 due on the first.',
      pineconeId: `${doc._id}-1`,
      metadata: { docName: doc.originalName, docType: 'rental', pageNumber: 2, chunkIndex: 1 },
    },
  ]);

  const foundChunks = await Chunk.find({
    userId: user.id,
    'metadata.docType': 'rental',
    pineconeId: { $in: [`${doc._id}-0`] },
  }).lean();
  assert.equal(foundChunks.length, 1);
  assert.equal(foundChunks[0].metadata.pageNumber, 1);

  const soon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  await Alert.insertMany([
    {
      userId: user.id,
      documentId: doc._id,
      alertType: 'expiry',
      message: 'Lease expires soon',
      severity: 'warning',
      dueDate: soon,
    },
  ]);

  // List documents with search & check clauseCount
  const listRes = await fetch(`${srv.baseUrl}/api/documents?search=lease&docType=rental`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  assert.equal(listRes.status, 200);
  const listJson = await listRes.json();
  assert.equal(listJson.data.pagination.total, 1);
  assert.equal(listJson.data.documents[0].clauseCount, 3);

  // Dashboard stats
  const statsRes = await fetch(`${srv.baseUrl}/api/dashboard/stats`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  assert.equal(statsRes.status, 200);
  const statsJson = await statsRes.json();
  assert.deepEqual(statsJson.data, {
    totalDocs: 1,
    activeAlerts: 1,
    docsByType: { rental: 1 },
  });

  // Alerts list returns populated documentId object for AlertCard compatibility
  const alertsRes = await fetch(`${srv.baseUrl}/api/alerts`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  assert.equal(alertsRes.status, 200);
  const alertsJson = await alertsRes.json();
  assert.equal(alertsJson.data.alerts.length, 1);
  assert.equal(alertsJson.data.alerts[0].documentId._id, doc._id);
  assert.equal(alertsJson.data.alerts[0].documentId.originalName, 'Apartment Lease 2026.pdf');

  // Cron endpoint fails closed when CRON_SECRET is unset, rejects unauthorized requests, and processes due alerts when authorized
  delete process.env.CRON_SECRET;
  const unsetCron = await fetch(`${srv.baseUrl}/api/cron/alerts`);
  assert.equal(unsetCron.status, 503);
  process.env.CRON_SECRET = 'test-cron-secret';

  const unauthCron = await fetch(`${srv.baseUrl}/api/cron/alerts`);
  assert.equal(unauthCron.status, 401);

  const authCron = await fetch(`${srv.baseUrl}/api/cron/alerts`, {
    headers: { Authorization: 'Bearer test-cron-secret' },
  });
  assert.equal(authCron.status, 200);
  const cronJson = await authCron.json();
  assert.equal(cronJson.data.processed, 1);

  // Dismiss alert
  const alertId = alertsJson.data.alerts[0]._id;
  const dismissRes = await fetch(`${srv.baseUrl}/api/alerts/${alertId}/dismiss`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  assert.equal(dismissRes.status, 200);
  const dismissJson = await dismissRes.json();
  assert.equal(dismissJson.data.alert.dismissed, true);

  // Delete document cleans up chunks/alerts and decrements docCount
  const delRes = await fetch(`${srv.baseUrl}/api/documents/${doc._id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  assert.equal(delRes.status, 200);

  const remainingChunks = await Chunk.find({ documentId: doc._id }).lean();
  assert.equal(remainingChunks.length, 0);
  const updatedUser = await User.findById(user.id);
  assert.equal(updatedUser.docCount, 0);

  // Stale interrupted processing documents transition to failed on read
  const stuckDoc = await Document.create({
    userId: user.id,
    originalName: 'Interrupted Upload.pdf',
    fileUrl: 'https://example.com/stuck.pdf',
    filePublicId: 'wdis/test/stuck',
    fileType: 'pdf',
    status: 'extracting',
    processingProgress: 15,
  });
  const db = await getDb();
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  await db.execute({
    sql: 'UPDATE documents SET updated_at = ? WHERE id = ?',
    args: [tenMinutesAgo, stuckDoc._id],
  });

  const stuckRes = await fetch(`${srv.baseUrl}/api/documents/${stuckDoc._id}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  assert.equal(stuckRes.status, 200);
  const stuckJson = await stuckRes.json();
  assert.equal(stuckJson.data.document.status, 'failed');
  assert.match(stuckJson.data.document.errorMessage, /timed out/i);
});
