import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { ShoppingBag, Package, History, BarChart3, Store } from 'lucide-react';

/**
 * Navigasi bawah (Bottom Navigation) khusus perangkat mobile (md:hidden).
 * Mendukung tema terang dan mode gelap dengan kontras optimal.
 */
export function BottomNav() {
  const { isOwner, isPublic } = useAuth();

  const navItems = [
    {
      to: '/kasir',
      label: 'Kasir',
      icon: ShoppingBag,
      requiresAuth: true,
    },
    {
      to: '/produk',
      label: 'Produk',
      icon: Package,
      requiresAuth: true,
    },
    {
      to: '/riwayat',
      label: 'Riwayat',
      icon: History,
      requiresAuth: true,
    },
    {
      to: '/laporan',
      label: 'Laporan',
      icon: BarChart3,
      requiresOwner: true,
    },
    {
      to: '/katalog',
      label: 'Etalase',
      icon: Store,
      requiresAuth: false,
    },
  ];

  const visibleItems = navItems.filter((item) => {
    if (isPublic && item.requiresAuth) return false;
    if (item.requiresOwner && !isOwner) return false;
    return true;
  });

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-700 pb-safe shadow-[0_-4px_16px_rgba(0,0,0,0.04)] dark:shadow-[0_-4px_16px_rgba(0,0,0,0.4)] transition-colors">
      <div className="max-w-md mx-auto px-2 h-16 flex items-center justify-around">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center flex-1 h-full py-1 text-[11px] font-medium transition-all duration-150 select-none relative ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute top-0 w-8 h-1 bg-blue-600 dark:bg-blue-400 rounded-b-full shadow-2xs" />
                  )}
                  <div
                    className={`p-1 rounded-xl transition-all ${
                      isActive ? 'bg-blue-50 dark:bg-blue-950/60 transform scale-105' : ''
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="mt-0.5 tracking-tight">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
