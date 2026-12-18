import apiClient from './client';

export const usersApi = {
  async list(params = {}) {
    const { data } = await apiClient.get('/users', { params });
    return data;
  },
  async updateRole(userId, role) {
    const { data } = await apiClient.patch(`/users/${userId}/role`, { role });
    return data;
  },
};
