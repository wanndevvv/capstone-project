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
    invoiceNo: trx.id || `TRX-${Date.now()}`,
    totalAmount: Math.round(Number(trx.totalAmount || 0)),
    amountPaid: Math.round(Number(trx.cashGiven || trx.totalAmount || 0)),
    changeAmount: Math.round(Number(trx.change || 0)),
    paymentMethod: mappedPayment || 'CASH',
    note: trx.note || 'Transaksi POS Kasir Frozen Food Azizah',
    items: Array.isArray(trx.items)
      ? trx.items.map((item) => ({
          productId: item.id && item.id.length > 20 ? item.id : undefined,
          productName: item.name,
          unitPrice: Math.round(Number(item.price || 0)),
          quantity: Math.round(Number(item.qty || 1)),
          subtotal: Math.round(Number(item.subtotal || (item.price * item.qty))),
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
 * Mengambil daftar riwayat transaksi dari backend atau cache lokal.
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
