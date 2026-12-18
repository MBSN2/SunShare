<<<<<<< HEAD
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
=======
import client, { withDemoFallback } from './client';
import { mockStore } from './mockStore';

export async function fetchReadings(params = {}) {
  return withDemoFallback(
    () => client.get('/readings', { params }),
    () => mockStore.listReadings(params),
  );
}

export async function submitReading(installationId, payload, currentUser) {
  return withDemoFallback(
    () => client.post(`/installations/${installationId}/readings`, payload),
    () => mockStore.submitReading(installationId, payload, currentUser),
  );
}

export async function reviewReading(readingId, payload, coordinator) {
  return withDemoFallback(
    () => client.patch(`/readings/${readingId}/review`, payload),
    () => mockStore.reviewReading(readingId, payload, coordinator),
  );
}
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
