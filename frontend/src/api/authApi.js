const BASE = '/api/auth';

export const authApi = {
  register: (data) =>
    fetch(`${BASE}/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), credentials: 'include' }).then(handleResponse),

  login: (email, password) =>
    fetch(`${BASE}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }), credentials: 'include' }).then(handleResponse),

  logout: (token) =>
    fetch(`${BASE}/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, credentials: 'include' }).then(handleResponse),

  refresh: () =>
    fetch(`${BASE}/refresh`, { method: 'POST', credentials: 'include' }).then(handleResponse),

  verifyEmail: (code) =>
    fetch(`${BASE}/verify-email`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) }).then(handleResponse),

  resendVerification: (email) =>
    fetch(`${BASE}/resend-verification`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) }).then(handleResponse),

  forgotPassword: (email) =>
    fetch(`${BASE}/forgot-password`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) }).then(handleResponse),

  resetPassword: (code, password) =>
    fetch(`${BASE}/reset-password`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, password }) }).then(handleResponse),
};

const handleResponse = async (res) => {
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
};
