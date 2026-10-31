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
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    warning: 'bg-amber-50 text-amber-800 border-amber-200/80',
    danger: 'bg-rose-50 text-rose-800 border-rose-200/80',
    info: 'bg-blue-50 text-blue-800 border-blue-200/80',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const dotStyles = {
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
    info: 'bg-blue-500',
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

