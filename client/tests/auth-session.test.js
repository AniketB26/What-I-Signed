import assert from 'node:assert/strict';
import test from 'node:test';
import authStore from '../src/store/authStore.js';
import queryClient from '../src/store/queryClient.js';

const accountA = { id: 'account-a' };
const accountB = { id: 'account-b' };
const dashboardKey = ['dashboard', 'stats'];
const refreshResponse = (user, accessToken) => Response.json({ success: true, data: { user, accessToken } });

test('auth session lifecycle', async (t) => {
  const initialState = authStore.getInitialState();
  const session = () => authStore.getState();
  const storage = new Map();
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
  });
  t.after(() => {
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
    else Reflect.deleteProperty(globalThis, 'localStorage');
    queryClient.clear();
  });
  t.beforeEach(() => {
    session().logout();
    authStore.setState(initialState);
  });

  await t.test('fresh signed-out boot skips refresh even if initialize is called twice', async (st) => {
    const fetch = st.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected refresh'); });
    await Promise.all([session().initialize(), session().initialize()]);
    assert.equal(fetch.mock.callCount(), 0);
    assert.equal(session().isInitialized, true);
    assert.equal(session().isAuthenticated, false);
  });

  await t.test('returning session deduplicates startup and same-account refresh keeps cache', async (st) => {
    session().setAuth(accountA, 'old-token');
    authStore.setState(initialState);
    const fetch = st.mock.method(globalThis, 'fetch', async () => refreshResponse(accountA, 'fresh-token'));
    await Promise.all([session().initialize(), session().initialize()]);
    assert.equal(fetch.mock.callCount(), 1);
    assert.deepEqual(session().user, accountA);
    assert.equal(session().accessToken, 'fresh-token');
    queryClient.setQueryData(dashboardKey, { filings: 3 });
    await session().refresh();
    assert.deepEqual(queryClient.getQueryData(dashboardKey), { filings: 3 });
  });

  await t.test('logout and direct account switches clear cached and outstanding Dashboard data', async () => {
    session().setAuth(accountA, 'a-token');
    queryClient.setQueryData(dashboardKey, { filings: 3 });
    let resolveOld;
    const oldQuery = queryClient.fetchQuery({
      queryKey: ['dashboard', 'recent'],
      queryFn: () => new Promise((resolve) => { resolveOld = resolve; }),
    }).catch(() => {});
    session().logout();
    assert.equal(queryClient.getQueryData(dashboardKey), undefined);
    assert.equal(storage.size, 0);
    session().setAuth(accountB, 'b-token');
    resolveOld(['private filing']);
    await oldQuery;
    assert.equal(queryClient.getQueryData(['dashboard', 'recent']), undefined);
    queryClient.setQueryData(dashboardKey, { filings: 0 });
    session().setAuth(accountA, 'new-a-token');
    assert.equal(queryClient.getQueryData(dashboardKey), undefined);
  });

  await t.test('a late refresh cannot restore the previous account', async (st) => {
    session().setAuth(accountA, 'a-token');
    let finish;
    st.mock.method(globalThis, 'fetch', () => new Promise((resolve) => { finish = resolve; }));
    const pending = session().refresh();
    session().logout();
    session().setAuth(accountB, 'b-token');
    finish(refreshResponse(accountA, 'late-token'));
    assert.equal(await pending, null);
    assert.deepEqual(session().user, accountB);
    assert.equal(session().accessToken, 'b-token');
  });

  await t.test('an expired session clears cached data and prevents another signed-out refresh', async (st) => {
    session().setAuth(accountA, 'a-token');
    queryClient.setQueryData(dashboardKey, { filings: 3 });
    const fetch = st.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }));
    assert.equal(await session().refresh(), null);
    assert.equal(session().isAuthenticated, false);
    assert.equal(queryClient.getQueryData(dashboardKey), undefined);
    assert.equal(await session().refresh(), null);
    assert.equal(fetch.mock.callCount(), 1);
  });
});
