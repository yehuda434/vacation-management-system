import axios, { AxiosError } from 'axios';

export const AUTH_TOKEN_KEY = 'vacations_auth_token';
export const AUTH_USER_KEY = 'vacations_auth_user';

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').trim();
export const API_BASE_URL = rawBaseUrl.endsWith('/')
  ? rawBaseUrl.slice(0, -1)
  : rawBaseUrl;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getVacationImageUrl(imageName: string): string {
  return `${API_BASE_URL}/vacations/images/${encodeURIComponent(imageName)}`;
}

export function extractErrorMessage(
  error: unknown,
  fallbackMessage = 'Something went wrong. Please try again.'
): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{ message?: string }>;
    const apiMessage = axiosErr.response?.data?.message;
    if (typeof apiMessage === 'string' && apiMessage.trim().length > 0) {
      return apiMessage;
    }
    if (axiosErr.message) {
      return axiosErr.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallbackMessage;
}
