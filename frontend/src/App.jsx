import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { TransactionProvider } from './context/TransactionContext';
import { AppRoutes } from './routes/AppRoutes';

/**
 * Komponen utama (Root Component) aplikasi Frozen Food Azizah.
 * Memasang konteks tema (Dark/Light/System), otentikasi global,
 * manajemen transaksi CRUD, dan router aplikasi.
 */
function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <TransactionProvider>
            <AppRoutes />
          </TransactionProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
