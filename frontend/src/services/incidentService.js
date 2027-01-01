import api from './api';

export const incidentService = {
  getIncidents: (params = {}) => api.get('/incidents', { params }).then((r) => r.data),
  getIncidentById: (id) => api.get(`/incidents/${id}`).then((r) => r.data),
  createIncident: (formData) =>
    api
      .post('/incidents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  updateIncident: (id, payload) => api.patch(`/incidents/${id}`, payload).then((r) => r.data),
  assignIncident: (id, payload) =>
    api.patch(`/admin/incidents/${id}/assign`, payload).then((r) => r.data),
  updateStatus: (id, payload) =>
    api.patch(`/incidents/${id}/status`, payload).then((r) => r.data),
  addAttachments: (id, formData) =>
    api
      .post(`/incidents/${id}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  getComments: (id) => api.get(`/incidents/${id}/comments`).then((r) => r.data),
  addComment: (id, payload) =>
    api.post(`/incidents/${id}/comments`, payload).then((r) => r.data),
};
