const KEY = 'gdg_token';
export const AUTH_EXPIRED = 'gdg:auth-expired';

export const getToken = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};
export const setToken = (token) => {
  try { localStorage.setItem(KEY, token); } catch { /* storage unavailable */ }
};
export const clearToken = () => {
  try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
};
