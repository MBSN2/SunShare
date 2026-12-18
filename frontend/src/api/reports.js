import apiClient from './client';

export const reportsApi = {
  async getEnergyReport(params = {}) {
    const { data } = await apiClient.get('/reports/energy', { params });
    return data;
  },
  async exportEnergyReportCsv(params = {}) {
    const response = await apiClient.get('/reports/energy/export', {
      params,
      responseType: 'blob',
    });
    return response.data;
  },
  async listEmissionFactors() {
    const { data } = await apiClient.get('/emission-factors');
    return data;
  },
  async createEmissionFactor(payload) {
    const { data } = await apiClient.post('/emission-factors', payload);
    return data;
  },
  async deleteEmissionFactor(id) {
    await apiClient.delete(`/emission-factors/${id}`);
  },
};
