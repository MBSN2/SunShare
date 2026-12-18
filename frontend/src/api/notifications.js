<<<<<<< HEAD
import apiClient from './client';

export const notificationsApi = {
  async list() {
    const { data } = await apiClient.get('/notifications');
    return data;
  },
  async markRead(id) {
    const { data } = await apiClient.patch(`/notifications/${id}/read`);
    return data;
  },
  async markAllRead() {
    const { data } = await apiClient.patch('/notifications/read-all');
    return data;
  },
};
=======
import client, { withDemoFallback } from './client';
import { mockStore } from './mockStore';

export async function fetchNotifications(userId) {
  return withDemoFallback(
    () => client.get('/notifications'),
    () => mockStore.listNotifications(userId),
  );
}

export async function markNotificationRead(id) {
  return withDemoFallback(
    () => client.patch(`/notifications/${id}/read`),
    () => mockStore.markNotificationRead(id),
  );
}
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
