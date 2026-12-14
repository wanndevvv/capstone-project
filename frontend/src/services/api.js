/**
 * Klien HTTP terpusat berbasis Axios untuk komunikasi jaringan (networking calls)
 * antara Frontend dan REST API Backend (/api/v1).
 *
 * Mengikuti ketentuan Side Quest:
 * - Decoupled client dengan konfigurasi base URL.
 * - Header bawaan application/json.
 * - Request interceptor untuk menyisipkan Bearer Token JWT autentikasi.
 * - Response interceptor untuk standardisasi penanganan error jaringan/API.
 */

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // Timeout 30 detik untuk mengakomodasi cold-start Neon DB & request AI
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Interceptor Request: Sisipkan token JWT jika pengguna sudah login
apiClient.interceptors.request.use(
  (config) => {
    try {
      const authData = localStorage.getItem('frozen_food_azizah_auth');
      if (authData) {
        const parsed = JSON.parse(authData);
        if (parsed?.token) {
          config.headers.Authorization = `Bearer ${parsed.token}`;
        }
      }
    } catch {
      // Abaikan jika parsing gagal
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor Response: Tangani error global dengan pesan ramah pengguna
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Normalisasi pesan kesalahan dari backend
    const errorMessage =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      'Terjadi kendala koneksi ke server. Silakan coba beberapa saat lagi.';

    // Logging terstruktur untuk mempermudah audit dan debugging
    console.warn(`[API Error] ${error.config?.method?.toUpperCase()} ${error.config?.url}:`, errorMessage);

    const status = error.response?.status;
    const reqUrl = String(error.config?.url || '');
    const isAuthAttempt = reqUrl.includes('/auth/login') || reqUrl.includes('/auth/change-password');

    // Jika token JWT kadaluwarsa/tidak sah saat mengakses endpoint terproteksi, picu logout otomatis
    if (status === 401 && !isAuthAttempt && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:expired', { detail: errorMessage }));
    }

    const enhancedError = new Error(errorMessage);
    enhancedError.status = status;
    enhancedError.response = error.response;
    return Promise.reject(enhancedError);
  }
);

export default apiClient;

