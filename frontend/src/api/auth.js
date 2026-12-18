<<<<<<< HEAD
import apiClient from './client';

export const authApi = {
  async register(payload) {
    const { data } = await apiClient.post('/auth/register', payload);
    return data;
  },
  async login(payload) {
    const { data } = await apiClient.post('/auth/login', payload);
    return data;
  },
  async me() {
    const { data } = await apiClient.get('/auth/me');
    return data;
  },
};
=======
import client, { withDemoFallback } from './client';
import { mockStore } from './mockStore';

export async function loginRequest(email, password) {
  return withDemoFallback(
    () => client.post('/auth/login', { email, password }),
    () => mockStore.login(email),
  );
}

export async function registerRequest(payload) {
  return withDemoFallback(
    () => client.post('/auth/register', payload),
    () => mockStore.register(payload),
  );
}
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
