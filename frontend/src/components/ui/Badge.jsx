import React from 'react';

/**
 * Komponen label badge status dengan tampilan minimalis dan kontras tinggi.
 * Mendukung Mode Gelap (Dark Mode).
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
    success: 'bg-white/95 dark:bg-slate-800/95 text-slate-800 dark:text-slate-100 border-slate-200/90 dark:border-slate-700 shadow-2xs backdrop-blur-xs',
    warning: 'bg-white/95 dark:bg-slate-800/95 text-slate-800 dark:text-slate-100 border-slate-200/90 dark:border-slate-700 shadow-2xs backdrop-blur-xs',
    danger: 'bg-white/95 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60 shadow-2xs backdrop-blur-xs',
    info: 'bg-white/95 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900/60 shadow-2xs backdrop-blur-xs',
    neutral: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  };

  const dotStyles = {
    success: 'bg-emerald-600 dark:bg-emerald-400',
    warning: 'bg-amber-500 dark:bg-amber-400',
    danger: 'bg-rose-600 dark:bg-rose-400',
    info: 'bg-blue-600 dark:bg-blue-400',
    neutral: 'bg-slate-400 dark:bg-slate-500',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${variantStyles[variant] || variantStyles.neutral} ${className}`}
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
