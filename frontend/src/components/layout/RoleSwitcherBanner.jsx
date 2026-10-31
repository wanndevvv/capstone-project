import React from 'react';
import { useAuth } from '../../context/useAuth';
import { ShieldAlert, UserCheck, Users } from 'lucide-react';

/**
 * Banner pengalih peran (Role Switcher) di bagian atas untuk mempermudah demonstrasi
 * hak akses Owner, Kasir/Staff, dan Pelanggan Publik tanpa backend.
 */
export function RoleSwitcherBanner() {
  const { currentRole, switchRole } = useAuth();

  return (
    <div className="bg-slate-900 text-slate-200 text-xs px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800">
      <div className="flex items-center gap-1.5 font-medium text-slate-300">
        <ShieldAlert className="w-3.5 h-3.5 text-blue-400" />
        <span className="hidden sm:inline">Simulasi Hak Akses:</span>
        <span className="font-semibold text-white">
          {currentRole === 'owner' ? 'Owner (Pemilik)' : currentRole === 'staff' ? 'Kasir (Staff)' : 'Publik (Pelanggan)'}
        </span>
      </div>

      <div className="flex items-center gap-1 bg-slate-800/80 p-0.5 rounded-lg border border-slate-700">
        <button
          type="button"
          onClick={() => switchRole('owner')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
            currentRole === 'owner'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-400 hover:text-white'
          }`}
          title="Akses penuh semua fitur toko"
        >
          <UserCheck className="w-3 h-3" />
          Owner
        </button>

        <button
          type="button"
          onClick={() => switchRole('staff')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
            currentRole === 'staff'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-400 hover:text-white'
          }`}
          title="Akses kasir, lihat produk, dan mutasi stok"
        >
          <UserCheck className="w-3 h-3" />
          Kasir
        </button>

        <button
          type="button"
          onClick={() => switchRole('public')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
            currentRole === 'public'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-400 hover:text-white'
          }`}
          title="Katalog publik dan panduan tanpa login"
        >
          <Users className="w-3 h-3" />
          Publik
        </button>
      </div>
    </div>
  );
}
