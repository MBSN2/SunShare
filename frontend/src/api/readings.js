import apiClient from './client';

export const readingsApi = {
  async submit(installationId, payload) {
    const { data } = await apiClient.post(`/installations/${installationId}/readings`, payload);
    return data;
  },
  async importCsv(installationId, file) {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post(`/installations/${installationId}/readings/import`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async listByInstallation(installationId) {
    const { data } = await apiClient.get(`/installations/${installationId}/readings`);
    return data;
  },
  async list(params = {}) {
    const { data } = await apiClient.get('/readings', { params });
    return data;
  },
  async review(readingId, payload) {
    const { data } = await apiClient.patch(`/readings/${readingId}/review`, payload);
    return data;
  },
};
