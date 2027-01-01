import api from './api';

export const analyticsService = {
  getDashboard: () => api.get('/analytics/dashboard').then((r) => r.data),
  getAdminDashboard: () => api.get('/admin/analytics/dashboard').then((r) => r.data),
  getAdminStats: () => api.get('/admin/stats').then((r) => r.data),
  getEngineerDashboard: () => api.get('/engineer/dashboard').then((r) => r.data),
};
