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
