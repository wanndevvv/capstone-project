import React from 'react';
import { useAuth } from '../../context/useAuth';

/**
 * Komponen penanda status akun yang sedang aktif (Owner Aktif vs Kasir Aktif).
 * Membedakan peran secara visual dengan warna, ikon status, dan label yang jelas di seluruh dashboard.
 *
 * @param {Object} props
 * @param {string} [props.className] - Kelas tambahan Tailwind CSS untuk kontainer.
 */
export function ActiveRoleBadge({ className = '' }) {
  const { activeUser, isOwner } = useAuth();

  const roleLabel = isOwner ? 'Owner Aktif' : 'Kasir Aktif';
  const roleSubtitle = isOwner ? 'Pemilik Toko' : 'Petugas Kasir';
  const userName = activeUser?.name || roleSubtitle;

  return (
    <div className={`flex items-center gap-2.5 sm:gap-3 ${className}`}>
      {/* Detail Nama & Peran (Layar Tablet/Desktop) */}
      <div className="text-right hidden sm:block">
        <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 block uppercase tracking-wider">
          {roleLabel}
        </span>
        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block truncate max-w-[160px]">
          {userName}
        </span>
      </div>

      <div className="h-7 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />

      {/* Badge Pill Status Online dengan Animasi Dot */}
      <div
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors shrink-0 ${
          isOwner
            ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200/90 dark:border-blue-800/80 text-blue-700 dark:text-blue-300'
            : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/90 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300'
        }`}
        title={`Sesi aktif saat ini: ${roleLabel} (${userName})`}
      >
        <span
          className={`w-2 h-2 rounded-full animate-pulse shrink-0 ${
            isOwner ? 'bg-blue-500' : 'bg-emerald-500'
          }`}
        />
        <span className="truncate">{roleLabel}</span>
      </div>
    </div>
  );
}
