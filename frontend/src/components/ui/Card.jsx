import React from 'react';

/**
 * Komponen kartu konten standar dengan latar putih bersih semi-transparan
 * sehingga efek kisi interaktif kursor (InteractiveGrid) tetap terlihat di baliknya.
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
    ? 'cursor-pointer transition-all duration-200 hover:border-slate-300 hover:shadow-md active:scale-[0.99]'
    : '';

  return (
    <div
      onClick={onClick}
      className={`bg-white/90 backdrop-blur-xs rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden ${interactiveStyles} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
