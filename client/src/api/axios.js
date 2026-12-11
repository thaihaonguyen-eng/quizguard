import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'qg_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message || error.message || 'Đã xảy ra lỗi kết nối máy chủ';

    if (status === 401 && !window.location.pathname.startsWith('/login')) {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }

    const enrichedError = new Error(message);
    enrichedError.status = status;
    enrichedError.details = error.response?.data?.details || null;
    return Promise.reject(enrichedError);
  }
);

export default api;
