// Central fetch wrapper that attaches the Authorization header automatically.
// Import and call apiFetch(token, url, options) from any API module.

export const apiFetch = async (token, url, options = {}) => {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { ...options, headers, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
};
