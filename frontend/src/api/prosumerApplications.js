import apiClient from './client';

export const prosumerApplicationsApi = {
  async submit(payload) {
    const { data } = await apiClient.post('/prosumer-applications', payload);
    return data;
  },
  async getMy() {
    const { data } = await apiClient.get('/prosumer-applications/my');
    return data;
  },
  async list(params = {}) {
    const { data } = await apiClient.get('/prosumer-applications', { params });
    return data;
  },
  async summary() {
    const { data } = await apiClient.get('/prosumer-applications/summary');
    return data;
  },
  async getById(id) {
    const { data } = await apiClient.get(`/prosumer-applications/${id}`);
    return data;
  },
  async updateChecklist(id, payload) {
    const { data } = await apiClient.patch(`/prosumer-applications/${id}/checklist`, payload);
    return data;
  },
  async approve(id, payload = {}) {
    const { data } = await apiClient.patch(`/prosumer-applications/${id}/approve`, payload);
    return data;
  },
  async reject(id, payload) {
    const { data } = await apiClient.patch(`/prosumer-applications/${id}/reject`, payload);
    return data;
  },
};
