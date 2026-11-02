import React, { useState, useEffect } from 'react';
import { TransactionContext } from './transaction-context-def';
import { MOCK_TRANSACTIONS } from '../data/mockData';

const STORAGE_KEY = 'frozen_food_azizah_transactions';

/**
 * Provider konteks transaksi untuk manajemen CRUD riwayat kasir.
 * Mendukung tambah transaksi dari POS, ubah transaksi, serta hapus aman dengan konfirmasi.
 */
export function TransactionProvider({ children }) {
  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback jika parsing JSON gagal
    }
    return MOCK_TRANSACTIONS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch {
      // Fallback jika quota storage penuh
    }
  }, [transactions]);

  /**
   * Menambahkan transaksi baru ke urutan paling atas
   */
  const addTransaction = (newTrx) => {
    setTransactions((prev) => [newTrx, ...prev]);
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
   * Menghapus transaksi berdasarkan ID
   */
  const deleteTransaction = (id) => {
    setTransactions((prev) => prev.filter((trx) => trx.id !== id));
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

