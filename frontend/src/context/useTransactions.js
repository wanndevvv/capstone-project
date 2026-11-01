import { useContext } from 'react';
import { TransactionContext } from './transaction-context-def';

/**
 * Hook kustom untuk mengakses data dan aksi transaksi (CRUD)
 */
export function useTransactions() {
  const context = useContext(TransactionContext);
  if (!context) {
    throw new Error('useTransactions harus digunakan di dalam TransactionProvider');
  }
  return context;
}

