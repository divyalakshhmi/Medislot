import axios from 'axios';

const API_BASE = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000/api/v1';

export const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  // If an explicit Authorization header was already attached, preserve it
  if (config.headers?.Authorization) {
    return config;
  }

  // Use platform token for platform admin routes
  if (config.url?.startsWith('/platform') || window.location.pathname.startsWith('/platform')) {
    const platformToken = localStorage.getItem('medislot_platform_token');
    if (platformToken) {
      config.headers.Authorization = `Bearer ${platformToken}`;
      return config;
    }
  }

  // Otherwise, use clinic admin access token
  const token = localStorage.getItem('medislot_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Automatic token refresh queue to maintain seamless session across refreshes and tab switches
let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

const subscribeTokenRefresh = (callback: (token: string) => void) => {
  refreshSubscribers.push(callback);
};

const onTokenRefreshed = (token: string) => {
  refreshSubscribers.forEach((callback) => callback(token));
  refreshSubscribers = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Only attempt refresh on 401 Unauthorized, and avoid infinite refresh loops
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      // If the failing request was already the login or refresh endpoint, reject immediately
      if (
        originalRequest.url?.includes('/auth/login') ||
        originalRequest.url?.includes('/auth/refresh') ||
        originalRequest.url?.includes('/auth/register')
      ) {
        return Promise.reject(error);
      }

      const refreshToken = localStorage.getItem('medislot_refresh_token');

      // If no refresh token is present at all, log out gracefully
      if (!refreshToken) {
        localStorage.removeItem('medislot_access_token');
        localStorage.removeItem('medislot_user');
        if (window.location.pathname.startsWith('/clinic') && !window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // Queue this request until token refresh completes
        return new Promise((resolve) => {
          subscribeTokenRefresh((newToken: string) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            resolve(api(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(`${API_BASE}/auth/refresh`, {
          refresh_token: refreshToken,
        });

        const newAccessToken = res.data.access_token;
        if (newAccessToken) {
          localStorage.setItem('medislot_access_token', newAccessToken);
          api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          onTokenRefreshed(newAccessToken);
          return api(originalRequest);
        }
      } catch (refreshErr) {
        // Refresh token itself is invalid or expired
        localStorage.removeItem('medislot_access_token');
        localStorage.removeItem('medislot_refresh_token');
        localStorage.removeItem('medislot_user');
        if (window.location.pathname.startsWith('/clinic') && !window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
