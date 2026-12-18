<<<<<<< HEAD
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
=======
import client, { withDemoFallback } from './client';
import { mockStore } from './mockStore';

export async function fetchEnergyReport(params = {}) {
  return withDemoFallback(
    () => client.get('/reports/energy', { params }),
    () => mockStore.getEnergyReport(params),
  );
}

export async function fetchEmissionFactors() {
  return withDemoFallback(
    () => client.get('/emission-factors'),
    () => mockStore.listEmissionFactors(),
  );
}

export async function createEmissionFactor(payload) {
  return withDemoFallback(
    () => client.post('/emission-factors', payload),
    () => mockStore.createEmissionFactor(payload),
  );
}
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
