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
