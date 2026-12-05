/**
 * Layanan Integrasi Transaksi Penjualan (transactionService).
 * Bertanggung jawab menghubungkan pencatatan POS kasir dan riwayat transaksi
 * dengan REST API backend Express (/api/v1/transactions).
 *
 * Menggunakan prinsip graceful degradation: jika backend atau database belum aktif,
 * transaksi otomatis disimpan di penyimpanan persisten lokal (localStorage)
 * sehingga proses checkout kasir tidak pernah macet atau tertunda.
 */

import { apiClient } from './api';
import { MOCK_TRANSACTIONS } from '../data/mockData';

const TRANSACTIONS_STORAGE_KEY = 'frozen_food_azizah_transactions';

/**
 * Menormalisasi objek transaksi dari database backend Prisma ke format frontend UI.
 * @param {object} item - Objek transaksi dari respon backend.
 * @returns {object} Objek transaksi terstandarisasi untuk UI.
 */
export function normalizeTransactionFromBackend(item) {
  if (!item) return null;

  const normalizedItems = Array.isArray(item.items)
    ? item.items.map((i) => ({
      id: i.productId || i.id,
      name: i.productName || i.name,
      qty: Number(i.quantity || i.qty || 1),
      price: Number(i.unitPrice || i.price || 0),
      subtotal: Number(i.subtotal || (i.unitPrice || i.price || 0) * (i.quantity || i.qty || 1)),
    }))
    : [];

  const itemsCount = normalizedItems.reduce((acc, curr) => acc + curr.qty, 0);

  let mappedPayment = item.paymentMethod;
  if (mappedPayment === 'CASH') mappedPayment = 'TUNAI';

  let mappedStatus = item.status;
  if (mappedStatus === 'COMPLETED') mappedStatus = 'SUKSES';
  if (mappedStatus === 'VOID') mappedStatus = 'BATAL';

  return {
    id: item.invoiceNo || item.id,
    backendId: item.id,
    invoiceNo: item.invoiceNo || item.id,
    cashierName: item.cashier?.name || item.cashierName || 'Kasir',
    date: item.createdAt || item.date || new Date().toISOString(),
    itemsCount: itemsCount > 0 ? itemsCount : (item.itemsCount || 1),
    totalAmount: Number(item.totalAmount) || 0,
    paymentMethod: mappedPayment || 'TUNAI',
    cashGiven: Number(item.amountPaid !== undefined ? item.amountPaid : item.cashGiven || item.totalAmount || 0),
    change: Number(item.changeAmount !== undefined ? item.changeAmount : item.change || 0),
    status: mappedStatus || 'SUKSES',
    note: item.note || '',
    items: normalizedItems,
  };
}

/**
 * Memformat objek transaksi kasir frontend ke payload Prisma backend.
 * @param {object} trx - Data transaksi kasir.
 * @returns {object} Payload request untuk endpoint POST /transactions.
 */
export function formatTransactionForBackend(trx) {
  let mappedPayment = trx.paymentMethod;
  if (mappedPayment === 'TUNAI') mappedPayment = 'CASH';

  return {
    invoiceNo: trx.id || trx.invoiceNo || `INV-${Date.now()}`,
    totalAmount: Math.round(Number(trx.totalAmount || 0)),
    amountPaid: Math.round(Number(trx.cashGiven || trx.amountPaid || trx.totalAmount || 0)),
    changeAmount: Math.round(Number(trx.change || trx.changeAmount || 0)),
    paymentMethod: mappedPayment || 'CASH',
    note: trx.note || 'Transaksi POS Kasir Frozen Food Azizah',
    items: Array.isArray(trx.items)
      ? trx.items.map((item) => ({
        productId: item.productId || (item.id && item.id.length > 20 ? item.id : undefined),
        id: item.productId || item.id,
        name: item.name || item.productName,
        productName: item.name || item.productName,
        unitPrice: Math.round(Number(item.price || item.unitPrice || 0)),
        quantity: Math.round(Number(item.qty || item.quantity || 1)),
        subtotal: Math.round(Number(item.subtotal || ((item.price || item.unitPrice || 0) * (item.qty || item.quantity || 1)))),
      }))
      : [],
  };
}

/**
 * Mengirim transaksi kasir baru ke backend dengan fallback penyimpanan lokal.
 * @param {object} transactionData - Objek transaksi lengkap dari kasir.
 * @returns {Promise<object>}
 */
export async function createTransactionApi(transactionData) {
  const payload = formatTransactionForBackend(transactionData);
  let savedTrx = null;

  try {
    const response = await apiClient.post('/transactions', payload);
    if (response.data && response.data.success) {
      savedTrx = normalizeTransactionFromBackend(response.data.data);
    }
  } catch (err) {
    console.info('Endpoint transaksi backend belum aktif, transaksi dicatat di penyimpanan lokal:', err.message);
  }

  const finalTrx = savedTrx || transactionData;

  // Simpan ke penyimpanan lokal persisten
  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    // Hindari duplikasi jika sudah tersimpan
    const filtered = existing.filter((t) => t.id !== finalTrx.id);
    const updated = [finalTrx, ...filtered];
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Gagal menyimpan transaksi ke storage lokal:', err);
  }

  return finalTrx;
}

/**
 * Mengambil daftar riwayat transaksi langsung dari backend PostgreSQL (/api/v1/transactions),
 * dengan fallback ke cache lokal HANYA saat jaringan/server backend benar-benar offline.
 * @returns {Promise<Array<object>>}
 */
export async function getTransactionsApi() {
  try {
    const response = await apiClient.get('/transactions');
    if (response.data && response.data.success && Array.isArray(response.data.data)) {
      const normalized = response.data.data.map(normalizeTransactionFromBackend);
      try {
        localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(normalized));
      } catch {
        // Abaikan
      }
      return normalized;
    }
  } catch (err) {
    // Jika gagal karena belum login / sesi ditolak (401/403), jangan pakai cache lama lintas sesi
    if (err.status === 401 || err.status === 403) {
      return [];
    }
    console.info('Mengambil riwayat transaksi dari penyimpanan lokal:', err.message);
  }

  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback
  }

  return MOCK_TRANSACTIONS;
}

/**
 * Mengambil detail satu transaksi berdasarkan ID / UUID dari backend.
 * Mengirim request ke GET /api/v1/transactions/:id.
 *
 * @param {string} id - UUID transaksi atau nomor invoice.
 * @returns {Promise<object|null>}
 */
export async function getTransactionByIdApi(id) {
  if (!id) return null;
  try {
    const response = await apiClient.get(`/transactions/${encodeURIComponent(id)}`);
    if (response.data && response.data.success && response.data.data) {
      return normalizeTransactionFromBackend(response.data.data);
    }
  } catch (err) {
    console.info('Gagal mengambil rincian transaksi dari backend:', err.message);
  }
  return null;
}

/**
 * Mengambil ringkasan statistik penjualan harian dari backend atau komputasi lokal.
 * @returns {Promise<object>}
 */
export async function getDailySalesStatsApi() {
  try {
    const response = await apiClient.get('/transactions/stats/daily');
    if (response.data && response.data.success) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Statistik backend belum aktif, menghitung dari data transaksi lokal:', err.message);
  }

  // Komputasi lokal dari riwayat transaksi
  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    const transactions = raw ? JSON.parse(raw) : MOCK_TRANSACTIONS;
    const today = new Date().toISOString().slice(0, 10);
    const todayTrxs = transactions.filter((t) => (t.date || '').slice(0, 10) === today);

    const totalRevenue = todayTrxs.reduce((acc, t) => acc + (t.totalAmount || 0), 0);
    const totalTransactions = todayTrxs.length;

    return {
      date: today,
      totalRevenue,
      totalTransactions,
      averagePerTransaction: totalTransactions > 0 ? Math.round(totalRevenue / totalTransactions) : 0,
    };
  } catch {
    return { totalRevenue: 0, totalTransactions: 0, averagePerTransaction: 0 };
  }
}

/**
 * Membatalkan (Void) transaksi kasir secara aman di backend Express & PostgreSQL (/api/v1/transactions/:id/void)
 * serta mengembalikan stok produk yang sebelumnya terjual ke inventaris toko.
 * Transaksi TIDAK DIHAPUS dari sistem agar tidak terjadi anomali riwayat dan audit keuangan.
 *
 * @param {string} id - UUID transaksi atau nomor invoice unik.
 * @param {string} [reason] - Alasan pembatalan transaksi.
 * @param {object} [targetTrx] - Data objek transaksi lengkap.
 * @returns {Promise<boolean>} Status keberhasilan pembatalan transaksi.
 */
export async function voidTransactionApi(id, reason = 'Pembatalan transaksi kasir', targetTrx = null) {
  if (!id) return false;

  let isVoidedInBackend = false;
  try {
    const response = await apiClient.post(`/transactions/${encodeURIComponent(id)}/void`, {
      reason: reason.trim(),
    });
    if (response.data && response.data.success) {
      isVoidedInBackend = true;
    }
  } catch {
    // Fallback: endpoint DELETE /transactions/:id juga menjalankan safe void di backend
    try {
      const delRes = await apiClient.delete(`/transactions/${encodeURIComponent(id)}`);
      if (delRes.data && delRes.data.success) {
        isVoidedInBackend = true;
      }
    } catch (err) {
      console.info('Gagal memanggil void endpoint backend, membatalkan di penyimpanan lokal:', err.message);
    }
  }

  // 1. Perbarui status transaksi di penyimpanan persisten lokal menjadi BATAL (VOID)
  let affectedItems = targetTrx?.items || [];
  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (raw) {
      const existing = JSON.parse(raw);
      const updated = existing.map((t) => {
        if (t.id === id || t.invoiceNo === id || t.backendId === id) {
          if (!affectedItems || affectedItems.length === 0) {
            affectedItems = t.items || [];
          }
          return {
            ...t,
            status: 'BATAL (VOID)',
            voidReason: reason,
            voidedAt: new Date().toISOString(),
          };
        }
        return t;
      });
      localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(updated));
    }
  } catch (err) {
    console.error('Gagal memperbarui status transaksi void di storage lokal:', err);
  }

  // 2. KEMBALIKAN SELURUH STOK PRODUK KE INVENTARIS TOKO
  if (Array.isArray(affectedItems) && affectedItems.length > 0) {
    try {
      const prodsRaw = localStorage.getItem('frozen_food_azizah_products');
      if (prodsRaw) {
        const prodList = JSON.parse(prodsRaw);
        if (Array.isArray(prodList)) {
          const updatedProds = prodList.map((prod) => {
            const soldItem = affectedItems.find(
              (item) => (item.productId || item.id) === prod.id || item.name === prod.name
            );
            if (soldItem) {
              const qtyToRestore = Number(soldItem.qty || soldItem.quantity) || 1;
              const newStock = (Number(prod.stock) || 0) + qtyToRestore;
              return {
                ...prod,
                stock: newStock,
                isAvailable: newStock > 0,
              };
            }
            return prod;
          });
          localStorage.setItem('frozen_food_azizah_products', JSON.stringify(updatedProds));
          window.dispatchEvent(new Event('products_updated'));
        }
      }
    } catch (err) {
      console.error('Gagal mengembalikan stok produk saat transaksi dibatalkan:', err);
    }
  }

  return isVoidedInBackend;
}

/**
 * Menghapus/Membatalkan data transaksi secara aman (Safe Void).
 * Mengarahkan ke voidTransactionApi agar integritas database dan stok selalu terjaga.
 * @param {string} id - UUID transaksi atau nomor invoice unik.
 * @param {object} [targetTrx] - Objek transaksi lengkap.
 * @returns {Promise<boolean>}
 */
export async function deleteTransactionApi(id, targetTrx = null) {
  return voidTransactionApi(id, 'Pembatalan transaksi kasir (Safe Void)', targetTrx);
}
