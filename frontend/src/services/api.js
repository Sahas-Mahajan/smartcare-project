import axios from 'axios';

// The React frontend communicates strictly with Express REST API (never directly with MongoDB)
const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor: Automatically attach JWT Bearer token if present
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem('smartcare_token') ||
      sessionStorage.getItem('smartcare_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: automatically unwrap the response payload or forward structured errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // If 401 Unauthorized occurs on protected request, optionally handle token expiration
    if (error.response?.status === 401) {
      // Don't auto-clear if attempting login/register itself
      const requestUrl = error.config?.url || '';
      if (!requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register')) {
        localStorage.removeItem('smartcare_token');
        localStorage.removeItem('smartcare_user');
        sessionStorage.removeItem('smartcare_token');
        sessionStorage.removeItem('smartcare_user');
      }
    }

    const errorDetails = {
      message:
        error.response?.data?.message ||
        (error.code === 'ECONNABORTED'
          ? 'Request timed out'
          : error.message || 'Unable to connect to SmartCare API server'),
      statusCode: error.response?.status || 503,
      isNetworkError: !error.response,
      errors: error.response?.data?.errors || null,
    };
    return Promise.reject(errorDetails);
  }
);

export default api;
