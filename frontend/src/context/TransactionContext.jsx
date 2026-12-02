import React, { useState, useEffect, useCallback } from 'react';
import { TransactionContext } from './transaction-context-def';
import { useAuth } from './useAuth';
import { MOCK_TRANSACTIONS } from '../data/mockData';
import {
  getTransactionsApi,
  createTransactionApi,
  voidTransactionApi,
} from '../services/transactionService';

const STORAGE_KEY = 'frozen_food_azizah_transactions';

/**
 * Provider konteks transaksi untuk manajemen CRUD riwayat kasir.
 * Mendukung tambah transaksi dari POS, ubah transaksi, serta sinkronisasi
 * otomatis dengan REST API backend Express (/api/v1/transactions).
 */
export function TransactionProvider({ children }) {
  const { isAuthenticated, currentRole, activeUser } = useAuth();

  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Bersihkan sisa transaksi dummy mock lama jika ada di storage
          const cleanTransactions = parsed.filter(
            (t) => !String(t.id).startsWith('TRX-20261031')
          );
          return cleanTransactions;
        }
      }
    } catch {
      // Fallback jika parsing JSON gagal
    }
    return [];
  });

  // Fungsi sinkronisasi ulang riwayat transaksi langsung dari database PostgreSQL backend
  const refreshTransactions = useCallback(async () => {
    if (!isAuthenticated) {
      setTransactions([]);
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Abaikan
      }
      return [];
    }

    try {
      const data = await getTransactionsApi();
      if (Array.isArray(data)) {
        // Selalu timpa dengan data terbaru dari backend (termasuk jika 0 atau semua VOID)
        setTransactions(data);
        return data;
      }
    } catch (err) {
      console.info('Sinkronisasi riwayat transaksi backend offline:', err.message);
    }
    return null;
  }, [isAuthenticated]);

  // Sinkronkan ulang saat status login / pengguna aktif / peran berubah (mencegah data berbeda antar browser)
  useEffect(() => {
    let isMounted = true;
    async function syncTransactions() {
      if (!isAuthenticated) {
        await Promise.resolve();
        if (isMounted) setTransactions([]);
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // Abaikan
        }
        return;
      }

      try {
        const data = await getTransactionsApi();
        if (isMounted && Array.isArray(data)) {
          setTransactions(data);
        }
      } catch (err) {
        console.info('Sinkronisasi riwayat transaksi backend offline:', err.message);
      }
    }
    syncTransactions();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, currentRole, activeUser?.id]);

  useEffect(() => {
    if (!isAuthenticated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch {
      // Fallback jika quota storage penuh
    }
  }, [transactions, isAuthenticated]);

  /**
   * Menambahkan transaksi baru ke urutan paling atas dan menyinkronkan ke backend
   */
  const addTransaction = async (newTrx) => {
    // Optimistic update: langsung tampilkan di UI kasir
    setTransactions((prev) => [newTrx, ...prev]);

    // Kirim ke backend dan perbarui UUID database jika tersimpan
    try {
      const savedTrx = await createTransactionApi(newTrx);
      if (savedTrx && savedTrx.backendId) {
        setTransactions((prev) =>
          prev.map((t) => (t.id === newTrx.id || t.invoiceNo === newTrx.id ? savedTrx : t))
        );
      }
    } catch (err) {
      console.info('Transaksi tersimpan lokal (backend belum terhubung):', err.message);
    }
  };

  /**
   * Memperbarui detail transaksi berdasarkan ID
   */
  const updateTransaction = (id, updatedFields) => {
    setTransactions((prev) =>
      prev.map((trx) => (trx.id === id ? { ...trx, ...updatedFields } : trx))
    );
  };

  /**
   * Membatalkan (Void) transaksi kasir secara aman:
   * 1. Mengubah status transaksi menjadi 'BATAL (VOID)' di state UI & storage.
   * 2. Mengembalikan seluruh kuantitas stok produk yang terjual ke inventaris toko.
   * 3. Menyinkronkan status pembatalan ke backend PostgreSQL via REST API.
   * 4. Memastikan data riwayat tetap tersimpan untuk audit (tidak dihapus/anomali).
   */
  const voidTransaction = async (id, reason = 'Pembatalan transaksi kasir', targetTrx = null) => {
    const target =
      targetTrx ||
      transactions.find((t) => t.id === id || t.invoiceNo === id || t.backendId === id);

    if (!target) return null;

    // 1. Update status transaksi menjadi BATAL (VOID) tanpa menghapus baris riwayat
    setTransactions((prev) =>
      prev.map((t) => {
        if (t.id === id || t.invoiceNo === id || (target.backendId && t.backendId === target.backendId)) {
          return {
            ...t,
            status: 'BATAL (VOID)',
            voidReason: reason,
            voidedAt: new Date().toISOString(),
          };
        }
        return t;
      })
    );

    // 2. Kembalikan stok produk ke penyimpanan lokal dan picu event sinkronisasi
    try {
      const prodsRaw = localStorage.getItem('frozen_food_azizah_products');
      if (prodsRaw && Array.isArray(target.items)) {
        const prodList = JSON.parse(prodsRaw);
        if (Array.isArray(prodList)) {
          const updatedProds = prodList.map((prod) => {
            const soldItem = target.items.find(
              (item) => (item.productId || item.id) === prod.id || item.name === prod.name
            );
            if (soldItem) {
              const qtyToRestore = Number(soldItem.qty || soldItem.quantity) || 1;
              const newStock = (Number(prod.stock) || 0) + qtyToRestore;
              return { ...prod, stock: newStock, isAvailable: newStock > 0 };
            }
            return prod;
          });
          localStorage.setItem('frozen_food_azizah_products', JSON.stringify(updatedProds));
          window.dispatchEvent(new Event('products_updated'));
        }
      }
    } catch (err) {
      console.warn('Gagal mengembalikan stok produk lokal saat void:', err);
    }

    // 3. Kirim permintaan void ke REST API backend Express & PostgreSQL
    const identifier = target.backendId || target.invoiceNo || target.id;
    try {
      await voidTransactionApi(identifier, reason, target);
    } catch (err) {
      console.info('Gagal memproses void di database backend:', err.message);
    }

    return target;
  };

  /**
   * Mengharmonisasi aksi delete/hapus agar menjalankan safe void
   * sehingga tidak terjadi anomali data riwayat dan stok selalu kembali.
   */
  const deleteTransaction = async (id, targetTrx = null) => {
    return voidTransaction(id, 'Pembatalan transaksi kasir (Safe Void)', targetTrx);
  };

  /**
   * Reset data kembali ke mock default
   */
  const resetTransactions = () => {
    setTransactions(MOCK_TRANSACTIONS);
  };

  const value = {
    transactions,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    voidTransaction,
    resetTransactions,
    refreshTransactions,
  };

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  );
}

