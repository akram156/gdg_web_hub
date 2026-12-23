import axios from 'axios';
import { getToken, clearToken, AUTH_EXPIRED } from './tokenStorage';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    // A 401 on a request that carried a token means the session ended. Login/register
    // failures are ordinary errors and must not trigger a sign-out.
    if (status === 401 && getToken() && !url.startsWith('/auth/login')) {
      clearToken();
      window.dispatchEvent(new Event(AUTH_EXPIRED));
    }
    return Promise.reject(error);
  }
);

// Resolves to the API envelope: { success, data, meta? }
export const request = (config) => api.request(config).then((res) => res.data);

export default api;
