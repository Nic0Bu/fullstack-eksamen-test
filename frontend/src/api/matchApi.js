import { apiFetch } from './apiClient';

export const matchApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(null, `/api/matches?${qs}`);
  },
  getRecent: (limit = 5) => apiFetch(null, `/api/matches/recent?limit=${limit}`),
  getById: (token, id) => apiFetch(token, `/api/matches/${id}`),
  create: (token, data) => apiFetch(token, '/api/matches', { method: 'POST', body: JSON.stringify(data) }),
  join: (token, id) => apiFetch(token, `/api/matches/${id}/join`, { method: 'POST' }),
  leave: (token, id) => apiFetch(token, `/api/matches/${id}/leave`, { method: 'POST' }),
};
