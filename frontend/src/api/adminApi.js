import { apiFetch } from './apiClient';

export const adminApi = {
  getDashboard: (token) => apiFetch(token, '/api/admin/dashboard'),
  getSecurityIncidents: (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(token, `/api/admin/security-incidents?${qs}`);
  },
};
