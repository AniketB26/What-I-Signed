import { create } from 'zustand';
import { apiPath } from '../utils/apiBase.js';
import queryClient from './queryClient.js';

const SESSION_HINT = 'wdis-session';

const hasSessionHint = () => {
  try {
    return localStorage.getItem(SESSION_HINT) === '1';
  } catch {
    return false;
  }
};

const setSessionHint = (active) => {
  try {
    if (active) localStorage.setItem(SESSION_HINT, '1');
    else localStorage.removeItem(SESSION_HINT);
  } catch {
    // Storage is optional; the active tab can still use its in-memory session.
  }
};

const useAuthStore = create((set, get) => {
  let pendingRefresh;

  const setAuth = (user, accessToken) => {
    queryClient.clear();
    setSessionHint(true);
    set((state) => ({
      user,
      accessToken,
      isAuthenticated: true,
      isInitialized: true,
      sessionVersion: state.sessionVersion + 1,
    }));
  };

  const logout = () => {
    queryClient.clear();
    setSessionHint(false);
    set((state) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isInitialized: true,
      sessionVersion: state.sessionVersion + 1,
    }));
  };

  const refresh = () => {
    const { sessionVersion, isAuthenticated } = get();
    if (!isAuthenticated && !hasSessionHint()) return Promise.resolve(null);
    if (pendingRefresh?.sessionVersion === sessionVersion) return pendingRefresh.promise;

    const request = { sessionVersion };
    request.promise = (async () => {
      try {
        const response = await fetch(apiPath('/api/auth/refresh'), {
          method: 'POST',
          credentials: 'include',
        });
        const result = response.ok ? await response.json() : null;
        if (get().sessionVersion !== sessionVersion) return null;

        const { user, accessToken } = result?.data ?? {};
        if (!result?.success || !user || !accessToken) {
          if (response.status === 401 || response.ok) logout();
          return null;
        }
        if (isAuthenticated && get().user?.id === user.id) set({ user, accessToken });
        else setAuth(user, accessToken);
        return accessToken;
      } catch {
        return null;
      }
    })().finally(() => {
      if (pendingRefresh === request) pendingRefresh = undefined;
    });
    pendingRefresh = request;
    return request.promise;
  };

  return {
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isInitialized: false,
    sessionVersion: 0,
    setAuth,
    logout,
    refresh,
    initialize: async () => {
      if (get().isInitialized) return;
      await refresh();
      set({ isInitialized: true });
    },
  };
});

export default useAuthStore;
