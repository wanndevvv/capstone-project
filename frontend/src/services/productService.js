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
  const ensureAllCategory = (list) => {
    const clean = Array.isArray(list) ? list : [];
    const hasAll = clean.some((c) => c.id === 'all');
    return hasAll ? clean : [{ id: 'all', name: 'Semua Kategori' }, ...clean];
  };

  try {
    const response = await apiClient.get('/categories');
    if (response.data && response.data.success && Array.isArray(response.data.data)) {
      const cats = ensureAllCategory(
        response.data.data.map((c) => ({
          id: c.id,
          name: c.name,
        }))
      );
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
      if (Array.isArray(parsed) && parsed.length > 0) return ensureAllCategory(parsed);
    }
  } catch {
    // Abaikan
  }

  return ensureAllCategory(CATEGORIES);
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
 * 1. Restok Produk Masuk ke database backend.
 * Mengirim request ke POST /api/v1/stock/restock.
 *
 * @param {object} params
 * @param {string} params.productId - UUID produk target.
 * @param {number} params.quantity - Jumlah unit masuk.
 * @param {number} [params.purchasePrice] - Harga beli distributor (opsional).
 * @param {string} [params.note] - Catatan nomor faktur/supplier.
 * @returns {Promise<object>} Data hasil restok dari backend.
 */
export async function restockProductApi({ productId, quantity, purchasePrice, note }) {
  const payload = {
    productId,
    quantity: Math.round(Number(quantity)),
    purchasePrice:
      purchasePrice !== undefined && purchasePrice !== null && !isNaN(Number(purchasePrice))
        ? Math.max(0, Math.round(Number(purchasePrice)))
        : undefined,
    note: note && note.trim() ? note.trim() : undefined,
  };
  const response = await apiClient.post('/stock/restock', payload);
  if (response.data && response.data.success) {
    return response.data.data;
  }
  throw new Error(response.data?.error?.message || 'Gagal mencatat restok ke database');
}

/**
 * 2. Koreksi Stok Opname Fisik Manual ke database backend (Khusus Owner).
 * Mengirim request ke POST /api/v1/stock/adjust.
 *
 * @param {object} params
 * @param {string} params.productId - UUID produk target.
 * @param {number} params.actualStock - Angka fisik riil hasil hitung langsung di freezer.
 * @param {string} params.reason - Alasan penyesuaian opname fisik.
 * @returns {Promise<object>} Data hasil koreksi stok dari backend.
 */
export async function adjustStockApi({ productId, actualStock, reason }) {
  const cleanReason = reason && reason.trim().length >= 3
    ? reason.trim()
    : 'Penyesuaian stok opname fisik';
  const payload = {
    productId,
    actualStock: Math.max(0, Math.round(Number(actualStock))),
    reason: cleanReason,
  };
  const response = await apiClient.post('/stock/adjust', payload);
  if (response.data && response.data.success) {
    return response.data.data;
  }
  throw new Error(response.data?.error?.message || 'Gagal mencatat penyesuaian stok ke database');
}

/**
 * 3. Mengambil riwayat buku besar mutasi stok dari database backend.
 * Mengirim request ke GET /api/v1/stock/movements.
 *
 * @param {object} [params] - Parameter filter pencarian dan paginasi.
 * @returns {Promise<Array<object>>} Daftar mutasi stok.
 */
export async function getStockMovementsApi(params = {}) {
  try {
    const response = await apiClient.get('/stock/movements', { params });
    const rawList = response.data?.data?.movements || response.data?.data;
    if (response.data && response.data.success && Array.isArray(rawList)) {
      return rawList.map((m) => {
        const isRestock = m.type === 'RESTOCK' || m.type === 'IN';
        const isAdjustment = m.type === 'ADJUSTMENT' || m.type === 'ADJUST';
        const isSale = m.type === 'SALE' || m.type === 'OUT';
        const qtyChange = m.quantityChange !== undefined ? m.quantityChange : (m.quantity || 0);

        let uiType = 'ADJUST';
        let typeName = 'Mutasi Stok';
        if (isRestock) {
          uiType = 'IN';
          typeName = 'Restok Masuk';
        } else if (isSale || qtyChange < 0) {
          uiType = 'OUT';
          typeName = isSale ? 'Penjualan POS' : 'Koreksi/Buang Rusak';
        } else if (isAdjustment) {
          uiType = 'ADJUST';
          typeName = 'Koreksi Stok';
        }

        return {
          id: m.id,
          date: m.createdAt || m.date || new Date().toISOString(),
          type: uiType,
          typeName: m.typeName || typeName,
          productName: m.product?.name || m.productName || 'Produk',
          sku: m.product?.sku || m.sku || '-',
          quantity: qtyChange,
          actor: m.createdByName || m.actor || 'Staf',
          note: m.note || '-',
        };
      });
    }
  } catch (err) {
    console.info('Gagal memuat log mutasi dari /stock/movements backend:', err.message);
  }

  // Fallback data mutasi lokal
  try {
    const raw = localStorage.getItem(MOVEMENTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Abaikan
  }
  return [];
}

/**
 * 4. Mengambil daftar produk dengan stok kritis/menipis di bawah minStock.
 * Mengirim request ke GET /api/v1/stock/low.
 *
 * @param {number} [limit=10] - Jumlah maksimal data.
 * @returns {Promise<Array<object>>}
 */
export async function getLowStockProductsApi(limit = 10) {
  try {
    const response = await apiClient.get('/stock/low', { params: { limit } });
    if (response.data && response.data.success && Array.isArray(response.data.data)) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Gagal memuat produk stok kritis backend:', err.message);
  }
  return [];
}

/**
 * 5. Mengambil katalog produk etalase publik (kuantitas stok disembunyikan).
 * Mengirim request ke GET /api/v1/public/products.
 *
 * @returns {Promise<Array<object>>}
 */
export async function getPublicProductsApi() {
  try {
    // Minta limit maksimal per halaman dan gabungkan seluruh halaman agar jumlah produk publik sinkron dengan dashboard
    const firstResponse = await apiClient.get('/public/products', {
      params: { page: 1, limit: 100 },
    });

    if (firstResponse.data && firstResponse.data.success && Array.isArray(firstResponse.data.data)) {
      let allItems = [...firstResponse.data.data];
      const totalPages = Number(firstResponse.data.meta?.totalPages) || 1;

      if (totalPages > 1) {
        const remainingRequests = [];
        for (let page = 2; page <= totalPages; page += 1) {
          remainingRequests.push(
            apiClient.get('/public/products', { params: { page, limit: 100 } })
          );
        }
        const remainingResponses = await Promise.all(remainingRequests);
        remainingResponses.forEach((res) => {
          if (res.data?.success && Array.isArray(res.data.data)) {
            allItems = allItems.concat(res.data.data);
          }
        });
      }

      // Ambil cache produk lokal sebagai sumber data pelengkap stok jika diperlukan
      let localProducts = [];
      try {
        const cached = localStorage.getItem('frozen_food_azizah_products');
        if (cached) localProducts = JSON.parse(cached) || [];
      } catch {
        localProducts = [];
      }

      return allItems.map((item) => {
        const img = item.imageUrl || item.image || '/logo-azizah.png';
        const categoryId = item.category?.id || item.categoryId || 'all';
        const categoryName = item.category?.name || item.categoryName || 'Makanan Beku';

        // Baca stok langsung dari backend database; fallback ke cache lokal jika backend tidak menyertakan stok
        let actualStock = 0;
        if (item.stock !== undefined && item.stock !== null) {
          actualStock = Number(item.stock) || 0;
        } else {
          const match = localProducts.find((p) => p.id === item.id || p.name === item.name);
          if (match && match.stock !== undefined) {
            actualStock = Number(match.stock) || 0;
          }
        }

        const isAvailable = actualStock > 0 || item.status === 'Tersedia';

        return {
          id: item.id,
          name: item.name,
          price: Number(item.price) || 0,
          unit: item.unit || 'pack',
          categoryId: categoryId,
          category: categoryId,
          categoryName: categoryName,
          image: img,
          imageUrl: img,
          description: item.description || '',
          isAvailable: isAvailable,
          stock: actualStock,
          minStock: Number(item.minStock) || 5,
        };
      });
    }
  } catch (err) {
    console.info('Gagal memuat produk dari /public/products, fallback ke produk lokal:', err.message);
  }
  return getProductsApi();
}

/**
 * 6. Mengambil daftar kategori publik tanpa autentikasi login.
 * Mengirim request ke GET /api/v1/public/categories.
 * @returns {Promise<Array<object>>}
 */
export async function getPublicCategoriesApi() {
  try {
    const response = await apiClient.get('/public/categories');
    if (response.data && response.data.success && Array.isArray(response.data.data)) {
      return response.data.data.map((c) => ({
        id: c.id,
        name: c.name,
        productCount: c.productCount || 0,
      }));
    }
  } catch (err) {
    console.info('Endpoint /public/categories backend offline, memuat data kategori reguler:', err.message);
  }
  return getCategoriesApi();
}

/**
 * 7. Mengambil detail satu kategori berdasarkan ID (UUID).
 * Mengirim request ke GET /api/v1/categories/:id.
 * @param {string} id - UUID kategori.
 * @returns {Promise<object|null>}
 */
export async function getCategoryByIdApi(id) {
  try {
    const response = await apiClient.get(`/categories/${id}`);
    if (response.data && response.data.success && response.data.data) {
      return response.data.data;
    }
  } catch (err) {
    console.info(`Gagal mengambil detail kategori ${id}:`, err.message);
  }
  return null;
}

/**
 * 8. Memperbarui stok produk secara langsung via endpoint produk.
 * Mengirim request ke POST /api/v1/products/:id/stock.
 * @param {string} id - UUID produk.
 * @param {{ quantityChange: number, type?: string, note?: string }} payload
 * @returns {Promise<object|null>}
 */
export async function updateProductStockApi(id, { quantityChange, type = 'RESTOCK', note = '' }) {
  try {
    const response = await apiClient.post(`/products/${id}/stock`, {
      quantityChange,
      type,
      note,
    });
    if (response.data && response.data.success) {
      return response.data.data;
    }
  } catch (err) {
    console.info(`Gagal memperbarui stok produk ${id} via /products/:id/stock:`, err.message);
  }
  return null;
}

/**
 * Mencatat penyesuaian stok produk (Stock Movement) ke backend.
 * Otomatis mengarahkan ke endpoint /stock/restock atau /stock/adjust sesuai jenis mutasi.
 *
 * @param {string} productId - ID produk yang disesuaikan.
 * @param {object} movementData - Detail pergerakan stok.
 * @returns {Promise<object>}
 */
export async function recordStockMovementApi(productId, movementData) {
  let backendResult = null;

  // Sambungkan ke endpoint backend baru sesuai jenis mutasi
  if (movementData.type === 'RESTOCK' || movementData.mode === 'IN') {
    backendResult = await restockProductApi({
      productId,
      quantity: movementData.quantityChange || movementData.quantity,
      purchasePrice: movementData.purchasePrice,
      note: movementData.note,
    });
  } else if (movementData.type === 'ADJUSTMENT' || movementData.mode === 'ADJUST' || movementData.mode === 'OUT') {
    backendResult = await adjustStockApi({
      productId,
      actualStock: movementData.actualStock !== undefined ? movementData.actualStock : movementData.stockAfter,
      reason: movementData.note || 'Penyesuaian stok fisik',
    });
  }

  // Simpan pula ke fallback riwayat mutasi lokal agar antarmuka instan responsif
  try {
    const raw = localStorage.getItem(MOVEMENTS_STORAGE_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    const nextList = [
      {
        id: backendResult?.movementId || `mov-${Date.now()}`,
        date: new Date().toISOString(),
        ...movementData,
      },
      ...existing,
    ];
    localStorage.setItem(MOVEMENTS_STORAGE_KEY, JSON.stringify(nextList));
  } catch {
    // Abaikan
  }

  return backendResult || movementData;
}
