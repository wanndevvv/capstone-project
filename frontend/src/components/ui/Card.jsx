import React from 'react';

/**
 * Komponen kartu konten standar dengan latar bersih semi-transparan
 * sehingga efek kisi interaktif kursor (InteractiveGrid) tetap terlihat di baliknya.
 * Mendukung Mode Gelap (Dark Mode) dengan kontras tinggi.
 *
 * @param {Object} props
 * @param {boolean} [props.isInteractive=false] - Tambahkan efek interaktif hover jika kartu dapat diklik.
 */
export function Card({
  children,
  className = '',
  isInteractive = false,
  onClick,
  ...rest
}) {
  const interactiveStyles = isInteractive
    ? 'cursor-pointer transition-all duration-200 hover:border-slate-300 dark:hover:border-slate-500 hover:shadow-md dark:hover:shadow-[0_8px_25px_rgba(0,0,0,0.6)] active:scale-[0.99]'
    : '';

  return (
    <div
      onClick={onClick}
      className={`bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs rounded-2xl border border-slate-200/90 dark:border-slate-700 text-slate-900 dark:text-slate-100 shadow-xs dark:shadow-[0_4px_20px_rgba(0,0,0,0.4)] overflow-hidden transition-colors ${interactiveStyles} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
