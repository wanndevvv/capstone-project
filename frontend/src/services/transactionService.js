/**
 * Layanan Integrasi Transaksi Penjualan (transactionService).
 * Bertanggung jawab menghubungkan pencatatan POS kasir dan riwayat transaksi
 * dengan REST API backend Express (/api/v1/transactions).
 *
 * Menggunakan graceful degradation: jika backend endpoint transaksi belum aktif atau server offline,
 * transaksi tetap tersimpan aman di localStorage agar penjualan kasir toko tidak terhenti.
 */

import { apiClient } from './api';

const TRANSACTIONS_STORAGE_KEY = 'frozen_food_azizah_transactions';

/**
 * Mengirim transaksi kasir baru ke backend.
 * @param {object} transactionData - Objek transaksi lengkap dari kasir.
 * @returns {Promise<object>}
 */
export async function createTransactionApi(transactionData) {
  try {
    const response = await apiClient.post('/transactions', transactionData);
    if (response.data && response.data.success) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Endpoint transaksi backend belum aktif, transaksi dicatat di penyimpanan lokal:', err.message);
  }

  // Simpan ke penyimpanan lokal persisten
  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    const updated = [transactionData, ...existing];
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Gagal menyimpan transaksi ke storage lokal:', err);
  }

  return transactionData;
}

/**
 * Mengambil daftar riwayat transaksi dari backend atau cache lokal.
 * @returns {Promise<Array<object>>}
 */
export async function getTransactionsApi() {
  try {
    const response = await apiClient.get('/transactions');
    if (response.data && response.data.success && Array.isArray(response.data.data)) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Mengambil riwayat transaksi dari penyimpanan lokal:', err.message);
  }

  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback
  }

  return [];
}

