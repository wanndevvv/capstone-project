import React from 'react';

/**
 * Komponen label badge status dengan tampilan minimalis dan kontras tinggi.
 * @param {Object} props
 * @param {'success' | 'warning' | 'danger' | 'info' | 'neutral'} [props.variant='neutral']
 * @param {boolean} [props.showDot=false]
 */
export function Badge({
  children,
  variant = 'neutral',
  showDot = false,
  className = '',
}) {
  const variantStyles = {
    success: 'bg-white/95 text-slate-800 border-slate-200/90 shadow-2xs backdrop-blur-xs',
    warning: 'bg-white/95 text-slate-800 border-slate-200/90 shadow-2xs backdrop-blur-xs',
    danger: 'bg-white/95 text-rose-700 border-rose-200 shadow-2xs backdrop-blur-xs',
    info: 'bg-white/95 text-blue-700 border-blue-200 shadow-2xs backdrop-blur-xs',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const dotStyles = {
    success: 'bg-emerald-600',
    warning: 'bg-amber-500',
    danger: 'bg-rose-600',
    info: 'bg-blue-600',
    neutral: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${variantStyles[variant] || variantStyles.neutral} ${className}`}
    >
      {showDot && (
        <span
          className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotStyles[variant] || dotStyles.neutral}`}
        />
      )}
      {children}
    </span>
  );
}

