<<<<<<< HEAD
import apiClient from './client';

export const communityApi = {
  async list(params = {}) {
    const { data } = await apiClient.get('/community-posts', { params });
    return data;
  },
  async create(payload) {
    const { data } = await apiClient.post('/community-posts', payload);
    return data;
  },
  async moderate(id, payload) {
    const { data } = await apiClient.patch(`/community-posts/${id}/moderate`, payload);
    return data;
  },
};
=======
import client, { withDemoFallback } from './client';
import { mockStore } from './mockStore';

export async function fetchCommunityPosts(params = {}) {
  return withDemoFallback(
    () => client.get('/community-posts', { params }),
    () => mockStore.listCommunityPosts(params),
  );
}

export async function createCommunityPost(payload, currentUser) {
  return withDemoFallback(
    () => client.post('/community-posts', payload),
    () => mockStore.createCommunityPost(payload, currentUser),
  );
}

export async function moderateCommunityPost(postId, status) {
  return withDemoFallback(
    () => client.patch(`/community-posts/${postId}/moderate`, { status }),
    () => mockStore.moderateCommunityPost(postId, status),
  );
}
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
