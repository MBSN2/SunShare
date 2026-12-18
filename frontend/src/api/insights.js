import client, { withDemoFallback } from './client';
import { mockStore } from './mockStore';

export async function fetchCommunityInsights(params = {}) {
  return withDemoFallback(
    () => client.get('/insights/community', { params }),
    () => mockStore.getCommunityInsights(params),
  );
}
