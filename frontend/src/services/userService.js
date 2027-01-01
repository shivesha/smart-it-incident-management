import api from './api';

export const userService = {
  getUsers: (params = {}) => api.get('/admin/users', { params }).then((r) => r.data),
  getUserById: (id) => api.get(`/admin/users/${id}`).then((r) => r.data),
  createUser: (payload) => api.post('/admin/users', payload).then((r) => r.data),
  updateUser: (id, payload) => api.patch(`/admin/users/${id}`, payload).then((r) => r.data),
};
