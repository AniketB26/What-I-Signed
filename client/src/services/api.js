import axios from 'axios';
import useAuthStore from '../store/authStore';
import { API_URL } from '../utils/apiBase';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — attach access token
api.interceptors.request.use(
  (config) => {
    const { accessToken: token, sessionVersion } = useAuthStore.getState();
    config.sessionVersion = sessionVersion;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle 401 with token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    const { accessToken, isAuthenticated, refresh, sessionVersion } = useAuthStore.getState();
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.startsWith('/api/auth/') &&
      isAuthenticated &&
      originalRequest.sessionVersion === sessionVersion
    ) {
      originalRequest._retry = true;
      const token = originalRequest.headers.Authorization === `Bearer ${accessToken}`
        ? await refresh()
        : accessToken;
      if (token && useAuthStore.getState().sessionVersion === sessionVersion) {
        return api(originalRequest);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
