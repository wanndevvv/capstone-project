import React from 'react';
import { useTheme } from '../../context/useTheme';
import { Monitor, Sun, Moon } from 'lucide-react';

/**
 * Komponen Switcher Tema (Dark/Light/System) sesuai referensi desain pengguna.
 * Menampilkan label "Tema" di sisi kiri dan kapsul 3 ikon (Monitor, Sun, Moon)
 * dengan lingkaran aktif melingkari pilihan yang dipilih saat ini.
 *
 * @param {Object} props
 * @param {boolean} [props.showLabel=true] - Menampilkan label teks "Tema" di sebelah kiri.
 * @param {string} [props.className=''] - Class CSS tambahan untuk kontainer luar.
 */
export function ThemeToggle({ showLabel = true, className = '' }) {
  const { themeMode, setThemeMode } = useTheme();

  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      {showLabel && (
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 select-none">
          Tema
        </span>
      )}

      {/* Kapsul 3 Pilihan Tema: Sistem, Terang, Gelap */}
      <div
        role="group"
        aria-label="Pilihan Tema Aplikasi"
        className="inline-flex items-center p-1 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-300/80 dark:border-slate-700/80 shadow-2xs transition-colors"
      >
        {/* Opsi 1: Sistem */}
        <button
          type="button"
          onClick={() => setThemeMode('system')}
          aria-label="Gunakan tema sistem"
          aria-pressed={themeMode === 'system'}
          title="Mode Otomatis (Mengikuti Sistem)"
          className={`p-1.5 rounded-full transition-all duration-200 cursor-pointer ${
            themeMode === 'system'
              ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 ring-2 ring-blue-500/30 dark:ring-slate-500 shadow-xs scale-105'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Monitor className="w-3.5 h-3.5" strokeWidth={1.8} />
        </button>

        {/* Opsi 2: Terang (Light) */}
        <button
          type="button"
          onClick={() => setThemeMode('light')}
          aria-label="Gunakan mode terang"
          aria-pressed={themeMode === 'light'}
          title="Mode Terang (Light)"
          className={`p-1.5 rounded-full transition-all duration-200 cursor-pointer ${
            themeMode === 'light'
              ? 'bg-white dark:bg-slate-800 text-amber-500 ring-2 ring-amber-500/30 dark:ring-slate-500 shadow-xs scale-105'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Sun className="w-3.5 h-3.5" strokeWidth={1.8} />
        </button>

        {/* Opsi 3: Gelap (Dark) */}
        <button
          type="button"
          onClick={() => setThemeMode('dark')}
          aria-label="Gunakan mode gelap"
          aria-pressed={themeMode === 'dark'}
          title="Mode Gelap (Dark)"
          className={`p-1.5 rounded-full transition-all duration-200 cursor-pointer ${
            themeMode === 'dark'
              ? 'bg-white dark:bg-slate-800 text-blue-400 dark:text-white ring-2 ring-slate-400 dark:ring-slate-400 shadow-xs scale-105'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Moon className="w-3.5 h-3.5" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}

