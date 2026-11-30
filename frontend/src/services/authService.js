/**
 * Layanan Autentikasi Pengguna (authService).
 * Bertanggung jawab menghubungkan antarmuka login frontend dengan endpoint REST API backend Express (/api/v1/auth).
 *
 * Mengelola:
 * 1. Pengiriman kredensial (username & password) via Axios.
 * 2. Normalisasi format peran pengguna ('OWNER'/'STAFF' -> 'owner'/'staff').
 * 3. Penyimpanan persisten token JWT dan profil sesi di localStorage.
 * 4. Pengecekan sesi aktif melalui endpoint /auth/me.
 */

import { apiClient } from './api';

export const AUTH_STORAGE_KEY = 'frozen_food_azizah_auth';

/**
 * Mengambil data autentikasi (token dan profil user) yang tersimpan di localStorage.
 * @returns {{ token: string, user: object } | null}
 */
export function getStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('Gagal membaca sesi autentikasi lokal:', err);
  }
  return null;
}

/**
 * Menyimpan data autentikasi (token JWT & user) ke localStorage.
 * @param {string} token - Token JWT dari backend.
 * @param {object} user - Objek data pengguna.
 */
export function saveStoredAuth(token, user) {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token, user }));
  } catch (err) {
    console.error('Gagal menyimpan sesi autentikasi:', err);
  }
}

/**
 * Menghapus data autentikasi dan token JWT dari localStorage.
 */
export function clearStoredAuth() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch (err) {
    console.error('Gagal menghapus sesi autentikasi:', err);
  }
}

/**
 * Menormalisasi objek user dari backend agar kompatibel dengan state frontend.
 * @param {object} rawUser - Objek pengguna dari backend.
 * @returns {object} Objek pengguna dengan role huruf kecil dan atribut badge.
 */
function normalizeUser(rawUser) {
  if (!rawUser) return null;
  const normalizedRole = (rawUser.role || '').toLowerCase();
  const isOwner = normalizedRole === 'owner';

  return {
    ...rawUser,
    role: normalizedRole,
    badge: isOwner ? 'Owner' : 'Kasir',
    email: rawUser.email || `${rawUser.username}@frozenazizah.id`,
  };
}

/**
 * Melakukan proses login ke REST API backend.
 * @param {string} username - Nama pengguna akun.
 * @param {string} password - Kata sandi akun.
 * @returns {Promise<{ token: string, user: object }>}
 */
export async function loginApi(username, password) {
  const response = await apiClient.post('/auth/login', {
    username: username.trim(),
    password,
  });

  if (response.data && response.data.success) {
    const { token, user: rawUser } = response.data.data;
    const user = normalizeUser(rawUser);
    saveStoredAuth(token, user);
    return { token, user };
  }

  throw new Error(response.data?.error?.message || 'Login gagal, periksa kredensial Anda');
}

/**
 * Mengambil profil pengguna yang sedang login berdasarkan token JWT di header.
 * @returns {Promise<object>}
 */
export async function getMeApi() {
  const response = await apiClient.get('/auth/me');
  if (response.data && response.data.success) {
    return normalizeUser(response.data.data);
  }
  throw new Error(response.data?.error?.message || 'Gagal mengambil data profil');
}

/**
 * Memperbarui kata sandi mandiri pengguna yang sedang login (Owner / Kasir).
 * Mengirim request ke PUT /api/v1/auth/change-password.
 *
 * @param {{ currentPassword?: string, newPassword: string }} payload
 * @returns {Promise<object>}
 */
export async function changePasswordApi(payload) {
  const response = await apiClient.put('/auth/change-password', payload);
  if (response.data && response.data.success) {
    return response.data;
  }
  throw new Error(response.data?.error?.message || 'Gagal memperbarui kata sandi');
}

/**
 * Mengakhiri sesi login pengguna.
 */
export function logoutApi() {
  clearStoredAuth();
}

