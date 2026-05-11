import axios from 'axios';
import { useAuthStore } from '../store/authStore';

export const api = axios.create({
  withCredentials: true,
  xsrfCookieName: 'csrf-token',
  xsrfHeaderName: 'x-csrf-token',
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Avoid infinite loops if refresh fails
    if (originalRequest.url === '/auth/refresh') {
      useAuthStore.getState().logout();
      return Promise.reject(error);
    }

    // Avoid intercepting auth errors on login or register endpoints
    if (originalRequest.url === '/auth/login' || originalRequest.url === '/auth/register') {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const { data } = await api.post<{ accessToken: string }>('/auth/refresh');
        useAuthStore.getState().setToken(data.accessToken);
        
        // Retry the original request
        return api(originalRequest);
      } catch (refreshError) {
        useAuthStore.getState().logout();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
