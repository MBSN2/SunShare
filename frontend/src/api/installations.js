import apiClient from './client';

export const installationsApi = {
  async list(params = {}) {
    const { data } = await apiClient.get('/installations', { params });
    return data;
  },
  async get(id) {
    const { data } = await apiClient.get(`/installations/${id}`);
    return data;
  },
  async create(payload) {
    const { data } = await apiClient.post('/installations', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/installations/${id}`, payload);
    return data;
  },
  async remove(id) {
    await apiClient.delete(`/installations/${id}`);
  },
};
