import { apiFetch } from './apiClient';

export const userApi = {
  getById: (token, id, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(token, `/api/users/${id}${qs ? '?' + qs : ''}`);
  },
  update: (token, id, data) =>
    apiFetch(token, `/api/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  uploadAvatar: (token, id, file) => {
    const form = new FormData();
    form.append('avatar', file);
    return fetch(`/api/users/${id}/avatar`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
      credentials: 'include',
    }).then((r) => r.json());
  },
  getLeaderboard: (token, tc = 'tc30') =>
    apiFetch(token, `/api/users/leaderboard?tc=${tc}`),
  getActivity: () => apiFetch(null, '/api/users/activity'),
  getAllUsers: (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(token, `/api/users?${qs}`);
  },
  ban: (token, id) => apiFetch(token, `/api/users/${id}/ban`, { method: 'PATCH' }),
  makeAdmin: (token, id) => apiFetch(token, `/api/users/${id}/make-admin`, { method: 'PATCH' }),
};
