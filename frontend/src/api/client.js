import axios from 'axios';

<<<<<<< HEAD
export const TOKEN_STORAGE_KEY = 'sunshare_token';
export const USER_STORAGE_KEY = 'sunshare_user';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
=======
const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 4000,
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  headers: {
    'Content-Type': 'application/json',
  },
});

<<<<<<< HEAD
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
=======
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('sunshare_token');
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

<<<<<<< HEAD
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent('sunshare:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (!data) {
    return error?.message || fallback;
  }
  if (data.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
    const details = Object.entries(data.fieldErrors)
      .map(([field, msg]) => `${field}: ${msg}`)
      .join(' • ');
    return `${data.message || 'Validation failed'} (${details})`;
  }
  return data.message || data.error || fallback;
}

export default apiClient;
=======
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
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
