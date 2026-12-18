<<<<<<< HEAD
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
=======
import client, { withDemoFallback } from './client';
import { mockStore } from './mockStore';

export async function fetchInstallations(params = {}) {
  return withDemoFallback(
    () => client.get('/installations', { params }),
    () => mockStore.listInstallations(params),
  );
}

export async function createInstallation(payload, currentUser) {
  return withDemoFallback(
    () => client.post('/installations', payload),
    () => mockStore.createInstallation(payload, currentUser),
  );
}

export async function fetchInstallationDetail(id) {
  return withDemoFallback(
    () => client.get(`/insights/installation/${id}`),
    () => mockStore.getInstallationDetail(id),
  );
}
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
