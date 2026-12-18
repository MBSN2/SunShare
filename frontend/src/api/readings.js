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
