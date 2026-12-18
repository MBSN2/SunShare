import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 4000,
  headers: {
    'Content-Type': 'application/json',
  },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('sunshare_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Helper: calls real Spring Boot API first, and falls back to the local cooperative demo store
// when the backend server is unavailable (network error / 404 proxy error during frontend-only development).
export async function withDemoFallback(apiCall, fallbackFn) {
  try {
    const res = await apiCall();
    return { data: res.data, isDemo: false };
  } catch (err) {
    const isBackendMissing =
      !err.response || err.response.status === 502 || err.response.status === 503 || err.response.status === 504;
    if (isBackendMissing) {
      return { data: fallbackFn(), isDemo: true };
    }
    throw err;
  }
}

export default client;
