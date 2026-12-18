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
