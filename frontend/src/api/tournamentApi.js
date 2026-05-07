import { apiFetch } from './apiClient';

export const tournamentApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(null, `/api/tournaments?${qs}`);
  },
  getUpcoming: () => apiFetch(null, '/api/tournaments/upcoming'),
  getById: (id) => apiFetch(null, `/api/tournaments/${id}`),
  create: (token, data) => apiFetch(token, '/api/tournaments', { method: 'POST', body: JSON.stringify(data) }),
  edit: (token, id, data) => apiFetch(token, `/api/tournaments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  join: (token, id) => apiFetch(token, `/api/tournaments/${id}/join`, { method: 'POST' }),
  leave: (token, id) => apiFetch(token, `/api/tournaments/${id}/leave`, { method: 'POST' }),
  cancel: (token, id) => apiFetch(token, `/api/tournaments/${id}/cancel`, { method: 'PATCH' }),
  delete: (token, id) => apiFetch(token, `/api/tournaments/${id}`, { method: 'DELETE' }),
  start: (token, id) => apiFetch(token, `/api/tournaments/${id}/start`, { method: 'POST' }),
  nextRound: (token, id) => apiFetch(token, `/api/tournaments/${id}/next-round`, { method: 'POST' }),
};
