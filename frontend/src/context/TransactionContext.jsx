import React, { useState, useEffect } from 'react';
import { TransactionContext } from './transaction-context-def';
import { MOCK_TRANSACTIONS } from '../data/mockData';
import {
  getTransactionsApi,
  createTransactionApi,
  deleteTransactionApi,
} from '../services/transactionService';

const STORAGE_KEY = 'frozen_food_azizah_transactions';

/**
 * Provider konteks transaksi untuk manajemen CRUD riwayat kasir.
 * Mendukung tambah transaksi dari POS, ubah transaksi, serta sinkronisasi
 * otomatis dengan REST API backend Express (/api/v1/transactions).
 */
export function TransactionProvider({ children }) {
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

  // Sinkronisasi awal dengan backend saat aplikasi dimuat
  useEffect(() => {
    let isMounted = true;
    async function syncWithBackend() {
      try {
        const data = await getTransactionsApi();
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setTransactions(data);
        }
      } catch (err) {
        console.info('Sinkronisasi riwayat transaksi backend offline:', err.message);
      }
    }
    syncWithBackend();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch {
      // Fallback jika quota storage penuh
    }
  }, [transactions]);

  /**
   * Menambahkan transaksi baru ke urutan paling atas dan menyinkronkan ke backend
   */
  const addTransaction = async (newTrx) => {
    // Optimistic update: langsung tampilkan di UI kasir
    setTransactions((prev) => [newTrx, ...prev]);

    // Kirim ke backend (tersimpan ke database jika server & DB aktif)
    try {
      await createTransactionApi(newTrx);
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
   * Menghapus transaksi berdasarkan ID atau objek transaksi.
   * Menghapus dari state lokal, localStorage, dan database PostgreSQL backend.
   */
  const deleteTransaction = async (id, targetTrx = null) => {
    const trxToDelete =
      targetTrx ||
      transactions.find((t) => t.id === id || t.invoiceNo === id || t.backendId === id);
    const identifier = trxToDelete?.backendId || trxToDelete?.invoiceNo || trxToDelete?.id || id;

    // Optimistic update pada state UI
    setTransactions((prev) =>
      prev.filter(
        (trx) =>
          trx.id !== id &&
          trx.invoiceNo !== id &&
          (!trxToDelete?.backendId || trx.backendId !== trxToDelete.backendId)
      )
    );

    // Kirim permintaan penghapusan ke REST API backend Express & PostgreSQL
    try {
      await deleteTransactionApi(identifier);
    } catch (err) {
      console.warn('Gagal menghapus transaksi dari database:', err.message);
    }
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
    resetTransactions,
  };

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  );
}

