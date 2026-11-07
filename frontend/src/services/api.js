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
  timeout: 10000, // Timeout 10 detik untuk menjaga keandalan respon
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

    return Promise.reject(new Error(errorMessage));
  }
);

export default apiClient;

