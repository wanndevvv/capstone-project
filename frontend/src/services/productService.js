/**
 * Layanan Integrasi Produk dan Kategori (productService).
 * Bertanggung jawab menghubungkan katalog dan manajemen produk frontend
 * dengan REST API backend Express (/api/v1/products & /api/v1/categories).
 *
 * Menggunakan graceful degradation: jika backend endpoint produk belum aktif atau server offline,
 * layanan otomatis mengembalikan data lokal persisten agar operasional kasir tetap berjalan lancar.
 */

import { apiClient } from './api';
import { MOCK_PRODUCTS, CATEGORIES } from '../data/mockData';

const PRODUCTS_STORAGE_KEY = 'frozen_food_azizah_products';

/**
 * Mengambil daftar produk aktif dari backend atau cache lokal.
 * @returns {Promise<Array<object>>}
 */
export async function getProductsApi() {
  try {
    const response = await apiClient.get('/products');
    if (response.data && response.data.success && Array.isArray(response.data.data)) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Endpoint produk backend offline/belum aktif, memuat cache lokal:', err.message);
  }

  // Fallback persisten localStorage
  try {
    const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Abaikan error parse
  }
  return MOCK_PRODUCTS;
}

/**
 * Mengambil daftar kategori produk dari backend atau data lokal.
 * @returns {Promise<Array<object>>}
 */
export async function getCategoriesApi() {
  try {
    const response = await apiClient.get('/categories');
    if (response.data && response.data.success && Array.isArray(response.data.data)) {
      return response.data.data;
    }
  } catch {
    // Fallback kategori
  }
  return CATEGORIES;
}

/**
 * Menambahkan produk baru ke backend.
 * @param {object} productData - Data produk baru.
 * @returns {Promise<object>}
 */
export async function createProductApi(productData) {
  try {
    const response = await apiClient.post('/products', productData);
    if (response.data && response.data.success) {
      return response.data.data;
    }
  } catch (err) {
    console.warn('Gagal menyimpan produk ke backend:', err.message);
    throw err;
  }
}

/**
 * Memperbarui data produk ke backend.
 * @param {string} id - ID produk.
 * @param {object} updates - Kolom yang diperbarui.
 * @returns {Promise<object>}
 */
export async function updateProductApi(id, updates) {
  try {
    const response = await apiClient.put(`/products/${id}`, updates);
    if (response.data && response.data.success) {
      return response.data.data;
    }
  } catch (err) {
    console.warn('Gagal update produk ke backend:', err.message);
    throw err;
  }
}

