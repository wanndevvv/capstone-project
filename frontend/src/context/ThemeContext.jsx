import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ThemeContext } from './theme-context-def';

const THEME_STORAGE_KEY = 'theme_preference';

/**
 * Provider Tema Global (Dark Mode / Light Mode / System).
 * Mendukung preferensi manual (Terang / Gelap) serta sinkronisasi otomatis
 * dengan preferensi sistem operasi pengguna (prefers-color-scheme).
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children
 */
export function ThemeProvider({ children }) {
  // Ambil preferensi tema dari localStorage, fallback ke 'system'
  const [themeMode, setThemeModeState] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light' || saved === 'system') {
        return saved;
      }
    } catch {
      // Abaikan jika localStorage tidak dapat diakses
    }
    return 'system';
  });

  // Status apakah mode gelap saat ini aktif di dokumen
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem(THEME_STORAGE_KEY) || 'system';
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Handler untuk mengubah mode tema ('system' | 'light' | 'dark')
  const setThemeMode = useCallback((mode) => {
    if (mode === 'system' || mode === 'light' || mode === 'dark') {
      setThemeModeState(mode);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, mode);
      } catch {
        // Abaikan error localStorage
      }
    }
  }, []);

  // Terapkan class .dark pada elemen <html> dan perbarui color-scheme
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      let activeDark = false;
      if (themeMode === 'dark') {
        activeDark = true;
      } else if (themeMode === 'light') {
        activeDark = false;
      } else {
        // System
        activeDark = mediaQuery.matches;
      }

      setIsDark(activeDark);
      if (activeDark) {
        root.classList.add('dark');
        root.style.colorScheme = 'dark';
      } else {
        root.classList.remove('dark');
        root.style.colorScheme = 'light';
      }
    };

    applyTheme();

    const handleSystemChange = () => {
      if (themeMode === 'system') {
        applyTheme();
      }
    };

    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [themeMode]);

  const value = useMemo(
    () => ({
      themeMode,
      setThemeMode,
      isDark,
    }),
    [themeMode, setThemeMode, isDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

