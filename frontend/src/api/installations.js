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
