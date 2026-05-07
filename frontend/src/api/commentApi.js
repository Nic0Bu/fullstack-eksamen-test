import { apiFetch } from './apiClient';

export const commentApi = {
  getComments: (targetType, targetId) =>
    apiFetch(null, `/api/comments?targetType=${targetType}&targetId=${targetId}`),
  create: (token, data) =>
    apiFetch(token, '/api/comments', { method: 'POST', body: JSON.stringify(data) }),
  delete: (token, id) =>
    apiFetch(token, `/api/comments/${id}`, { method: 'DELETE' }),
  getRecent: (token) =>
    apiFetch(token, '/api/comments/recent'),
};
