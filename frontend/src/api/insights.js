<<<<<<< HEAD
import apiClient from './client';

export const insightsApi = {
  async getCommunity(params = {}) {
    const { data } = await apiClient.get('/insights/community', { params });
    return data;
  },
  async getInstallation(id, params = {}) {
    const { data } = await apiClient.get(`/insights/installations/${id}`, { params });
    return data;
  },
};
=======
import client, { withDemoFallback } from './client';
import { mockStore } from './mockStore';

export async function fetchCommunityInsights(params = {}) {
  return withDemoFallback(
    () => client.get('/insights/community', { params }),
    () => mockStore.getCommunityInsights(params),
  );
}
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
