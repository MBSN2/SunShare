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
