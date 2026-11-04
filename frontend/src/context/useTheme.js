import { useContext } from 'react';
import { ThemeContext } from './theme-context-def';

/**
 * Custom hook untuk mengakses state dan aksi tema (Dark/Light/System).
 * @returns {{ themeMode: 'system'|'light'|'dark', setThemeMode: Function, isDark: boolean }}
 */
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme harus digunakan di dalam ThemeProvider');
  }
  return context;
}

