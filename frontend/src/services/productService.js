/**
 * Layanan Integrasi Produk dan Kategori (productService).
 * Bertanggung jawab menghubungkan katalog dan manajemen produk frontend
 * dengan REST API backend Express (/api/v1/products & /api/v1/categories).
 *
 * Menggunakan prinsip graceful degradation: jika backend atau database belum aktif,
 * layanan otomatis mengembalikan dan menyimpan data lokal persisten agar operasional
 * kasir dan manajemen produk tetap berjalan tanpa henti.
 */

import { apiClient } from './api';
import { CATEGORIES } from '../data/mockData';

const PRODUCTS_STORAGE_KEY = 'frozen_food_azizah_products';
const CATEGORIES_STORAGE_KEY = 'frozen_food_azizah_categories';
const MOVEMENTS_STORAGE_KEY = 'frozen_food_azizah_stock_movements';

/**
 * Menormalisasi produk dari format Prisma backend ke format frontend UI.
 * @param {object} item - Objek produk dari respon backend.
 * @returns {object} Objek produk terstandarisasi untuk komponen UI.
 */
export function normalizeProductFromBackend(item) {
  if (!item) return null;
  const categoryName =
    typeof item.category === 'object' && item.category !== null
      ? item.category.name
      : item.categoryName || (typeof item.category === 'string' ? item.category : 'Semua Kategori');
  const categoryId =
    item.categoryId ||
    (typeof item.category === 'object' && item.category !== null ? item.category.id : null);
  const categorySlug =
    categoryId || (typeof item.category === 'string' ? item.category : 'all');

  return {
    id: item.id,
    sku: item.sku || `PRD-${String(item.id).slice(0, 8).toUpperCase()}`,
    name: item.name,
    category: categorySlug,
    categoryName: categoryName,
    categoryId: categoryId,
    price: Number(item.price) || 0,
    costPrice: Number(item.costPrice || Math.round(Number(item.price) * 0.85)) || 0,
    stock: Number(item.stock) || 0,
    minStock: Number(item.minStock) || 5,
    unit: item.unit || 'pcs',
    isAvailable: item.isActive !== undefined ? Boolean(item.isActive) : Number(item.stock) > 0,
    description: item.description || '',
    image: item.imageUrl || item.image || '/logo-azizah.png',
  };
}

/**
 * Memformat objek produk frontend ke format payload yang diterima backend Prisma.
 * @param {object} product - Data produk frontend.
 * @returns {object} Payload request untuk backend Express.
 */
export function formatProductForBackend(product) {
  return {
    name: product.name,
    categoryId: product.categoryId || (product.category !== 'all' ? product.category : undefined),
    category: product.category,
    price: Math.round(Number(product.price) || 0),
    stock: Math.round(Number(product.stock) || 0),
    minStock: Math.round(Number(product.minStock) || 0),
    unit: product.unit || 'pcs',
    description: product.description || '',
    imageUrl: product.image || product.imageUrl || '',
    image: product.image || product.imageUrl || '',
    isActive: product.isAvailable !== undefined ? Boolean(product.isAvailable) : true,
  };
}

/**
 * Mengambil daftar produk aktif dari backend atau cache lokal.
 * @returns {Promise<Array<object>>} Daftar produk terformat.
 */
export async function getProductsApi() {
  try {
    const response = await apiClient.get('/products');
    if (response.data && response.data.success && Array.isArray(response.data.data)) {
      const normalized = response.data.data.map(normalizeProductFromBackend);
      try {
        localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(normalized));
      } catch {
        // Abaikan jika storage penuh
      }
      return normalized;
    }
  } catch (err) {
    console.info('Endpoint produk backend offline, memuat data lokal:', err.message);
  }

  // Fallback persisten localStorage
  try {
    const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Abaikan error parse
  }
  return [];
}

/**
 * Mengambil daftar kategori produk dari backend atau data lokal.
 * @returns {Promise<Array<object>>}
 */
export async function getCategoriesApi() {
  try {
    const response = await apiClient.get('/categories');
    if (response.data && response.data.success && Array.isArray(response.data.data)) {
      const cats = response.data.data.map((c) => ({
        id: c.id,
        name: c.name,
      }));
      try {
        localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(cats));
      } catch {
        // Abaikan
      }
      return cats;
    }
  } catch (err) {
    console.info('Endpoint kategori backend offline, memuat data lokal:', err.message);
  }

  try {
    const saved = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Abaikan
  }

  return CATEGORIES;
}

/**
 * Menambahkan kategori baru ke backend.
 * @param {string} name - Nama kategori.
 * @returns {Promise<object>} Objek kategori baru.
 */
export async function createCategoryApi(name) {
  try {
    const response = await apiClient.post('/categories', { name });
    if (response.data && response.data.success) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Penyimpanan kategori backend belum aktif / gagal:', err.message);
  }
  return { id: `cat-${Date.now()}`, name };
}

/**
 * Memperbarui nama kategori di backend.
 * @param {string} id - ID kategori.
 * @param {string} name - Nama kategori baru.
 * @returns {Promise<object>}
 */
export async function updateCategoryApi(id, name) {
  try {
    const response = await apiClient.put(`/categories/${id}`, { name });
    if (response.data && response.data.success) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Update kategori backend belum aktif:', err.message);
  }
  return { id, name };
}

/**
 * Menghapus kategori di backend.
 * @param {string} id - ID kategori.
 * @returns {Promise<boolean>}
 */
export async function deleteCategoryApi(id) {
  try {
    await apiClient.delete(`/categories/${id}`);
    return true;
  } catch (err) {
    console.info('Hapus kategori backend belum aktif:', err.message);
    return false;
  }
}

/**
 * Menambahkan produk baru ke backend dengan sinkronisasi lokal instan.
 * @param {object} productData - Data produk baru.
 * @returns {Promise<object>} Objek produk yang berhasil disimpan.
 */
export async function createProductApi(productData) {
  const payload = formatProductForBackend(productData);
  let savedProduct = null;

  try {
    const response = await apiClient.post('/products', payload);
    if (response.data && response.data.success) {
      savedProduct = normalizeProductFromBackend(response.data.data);
    }
  } catch (err) {
    console.info('Penyimpanan produk backend belum siap, disimpan lokal:', err.message);
  }

  if (!savedProduct) {
    savedProduct = {
      ...productData,
      id: productData.id || `prod-${Date.now()}`,
      sku: productData.sku || `PRD-${Date.now().toString().slice(-6)}`,
    };
  }

  // Update localStorage
  try {
    const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    const existing = saved ? JSON.parse(saved) : [];
    const updated = [savedProduct, ...existing];
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('products_updated'));
  } catch {
    // Abaikan
  }

  return savedProduct;
}

/**
 * Memperbarui data produk ke backend dan storage lokal.
 * @param {string} id - ID produk.
 * @param {object} updates - Kolom yang diperbarui.
 * @returns {Promise<object>}
 */
export async function updateProductApi(id, updates) {
  const payload = formatProductForBackend(updates);
  let updatedProduct = null;

  try {
    const response = await apiClient.put(`/products/${id}`, payload);
    if (response.data && response.data.success) {
      updatedProduct = normalizeProductFromBackend(response.data.data);
    }
  } catch (err) {
    console.info('Pembaruan produk backend belum siap, diperbarui lokal:', err.message);
  }

  // Update localStorage
  try {
    const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    const existing = saved ? JSON.parse(saved) : [];
    const nextList = existing.map((p) => {
      if (p.id === id) {
        return updatedProduct || { ...p, ...updates };
      }
      return p;
    });
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(nextList));
    window.dispatchEvent(new Event('products_updated'));
  } catch {
    // Abaikan
  }

  return updatedProduct || { id, ...updates };
}

/**
 * Menghapus produk di backend dan storage lokal.
 * @param {string} id - ID produk.
 * @returns {Promise<boolean>}
 */
export async function deleteProductApi(id) {
  try {
    await apiClient.delete(`/products/${id}`);
  } catch (err) {
    console.info('Hapus produk backend belum aktif, dihapus dari lokal:', err.message);
  }

  try {
    const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    const existing = saved ? JSON.parse(saved) : [];
    const filtered = existing.filter((p) => p.id !== id);
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(filtered));
    window.dispatchEvent(new Event('products_updated'));
  } catch {
    // Abaikan
  }

  return true;
}

/**
 * Mencatat penyesuaian stok produk (Stock Movement) ke backend.
 * @param {string} productId - ID produk yang disesuaikan.
 * @param {object} movementData - Detail pergerakan stok.
 * @returns {Promise<object>}
 */
export async function recordStockMovementApi(productId, movementData) {
  try {
    const response = await apiClient.post(`/products/${productId}/stock`, movementData);
    if (response.data && response.data.success) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Pencatatan mutasi stok backend belum aktif, dicatat di lokal:', err.message);
  }

  // Fallback riwayat mutasi lokal
  try {
    const raw = localStorage.getItem(MOVEMENTS_STORAGE_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    const nextList = [
      {
        id: `mov-${Date.now()}`,
        date: new Date().toISOString(),
        ...movementData,
      },
      ...existing,
    ];
    localStorage.setItem(MOVEMENTS_STORAGE_KEY, JSON.stringify(nextList));
  } catch {
    // Abaikan
  }

  return movementData;
}
