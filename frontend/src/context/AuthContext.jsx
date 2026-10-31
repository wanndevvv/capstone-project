import React, { useState, useEffect } from 'react';
import { AuthContext } from './auth-context-def';
import { MOCK_ROLES } from '../data/mockData';

const STORAGE_KEY = 'frozen_food_azizah_active_role';

/**
 * Provider konteks otentikasi dan simulasi role untuk Frozen Food Azizah.
 * Memudahkan pengujian multi-peran (Owner, Kasir, dan Publik) secara lokal.
 */
export function AuthProvider({ children }) {
  // Muat role tersimpan di local storage atau default ke 'owner' untuk memudahkan evaluasi
  const [currentRole, setCurrentRole] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved && MOCK_ROLES[saved.toUpperCase()] ? saved : 'owner';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, currentRole);
  }, [currentRole]);

  const activeUser = MOCK_ROLES[currentRole.toUpperCase()] || MOCK_ROLES.PUBLIC;

  /**
   * Mengganti peran aktif (Owner, Staff, atau Public)
   * @param {'owner' | 'staff' | 'public'} roleName
   */
  const switchRole = (roleName) => {
    if (['owner', 'staff', 'public'].includes(roleName)) {
      setCurrentRole(roleName);
    }
  };

  /**
   * Masuk sebagai peran tertentu (simulasi login)
   */
  const loginAs = (roleName) => {
    switchRole(roleName);
  };

  /**
   * Keluar ke mode publik
   */
  const logout = () => {
    setCurrentRole('public');
  };

  const isOwner = currentRole === 'owner';
  const isStaff = currentRole === 'staff';
  const isPublic = currentRole === 'public';
  const isAuthenticated = currentRole === 'owner' || currentRole === 'staff';

  const value = {
    currentRole,
    activeUser,
    isOwner,
    isStaff,
    isPublic,
    isAuthenticated,
    switchRole,
    loginAs,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
