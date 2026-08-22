// Change this if your backend runs somewhere other than localhost:5000
const API_BASE = window.location.origin.includes('5500') || window.location.protocol === 'file:'
  ? 'http://localhost:5000'
  : window.location.origin;

const Auth = {
  getToken() { return localStorage.getItem('shs_token'); },
  getUser() {
    const raw = localStorage.getItem('shs_user');
    return raw ? JSON.parse(raw) : null;
  },
  setSession(token, user) {
    localStorage.setItem('shs_token', token);
    localStorage.setItem('shs_user', JSON.stringify(user));
  },
  clearSession() {
    localStorage.removeItem('shs_token');
    localStorage.removeItem('shs_user');
  },
  isLoggedIn() { return !!this.getToken(); }
};

async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = Auth.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  let data = null;
  try { data = await res.json(); } catch (e) { /* no body */ }

  if (!res.ok) {
    const message = (data && data.error) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}
