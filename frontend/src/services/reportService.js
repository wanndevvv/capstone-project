/**
 * Layanan Integrasi Laporan Omset & Analisis Penjualan (reportService).
 * Menghubungkan dashboard laporan owner dengan endpoint backend Express
 * (/api/v1/reports/summary & /api/v1/reports/top-products).
 *
 * Menerapkan graceful degradation: jika backend offline, data dihitung otomatis
 * dari transaksi persisten lokal.
 */

import { apiClient } from './api';

/**
 * Mengambil ringkasan omset dan metrik penjualan dari backend.
 * @param {object} params - { startDate, endDate, cashierId }
 * @returns {Promise<object|null>}
 */
export async function getReportsSummaryApi(params = {}) {
  try {
    const response = await apiClient.get('/reports/summary', { params });
    if (response.data && response.data.success && response.data.data) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Endpoint laporan backend offline / fallback lokal:', err.message);
  }
  return null;
}

/**
 * Mengambil daftar produk terlaris dari backend.
 * @param {object} params - { startDate, endDate, limit }
 * @returns {Promise<Array<object>|null>}
 */
export async function getTopProductsApi(params = {}) {
  try {
    const response = await apiClient.get('/reports/top-products', { params });
    if (response.data && response.data.success && Array.isArray(response.data.data)) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Endpoint top-products backend offline / fallback lokal:', err.message);
  }
  return null;
}

