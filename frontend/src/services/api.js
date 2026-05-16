import axios from 'axios';

const normalizeApiUrl = (url) => {
  const configuredUrl = (url || '').trim().replace(/\/+$/, '');

  const isLocalhostApi = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/api\/?$/i.test(configuredUrl);

  // Local development can use the backend dev server directly.
  if (configuredUrl && (import.meta.env.DEV || !isLocalhostApi)) return configuredUrl;

  // Production deployments should set VITE_API_URL to the deployed backend /api URL.
  // If a local development URL accidentally reaches production, use a relative API path
  // instead of trying to call the visitor's own localhost.
  return import.meta.env.DEV ? 'http://localhost:5000/api' : '/api';
};

export const API_URL = normalizeApiUrl(import.meta.env.VITE_API_URL);
export const API_ORIGIN = API_URL.replace(/\/api\/?$/, '');

export const getUploadUrl = (filename) => {
  if (!filename) return '';
  if (/^https?:\/\//i.test(filename)) return filename;
  return `${API_ORIGIN}/uploads/${filename}`;
};

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
