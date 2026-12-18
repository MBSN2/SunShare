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
