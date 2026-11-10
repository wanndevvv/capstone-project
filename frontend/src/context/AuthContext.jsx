import React, { useState, useEffect } from 'react';
import { AuthContext } from './auth-context-def';
import { MOCK_ROLES } from '../data/mockData';
import {
  loginApi,
  getMeApi,
  logoutApi,
  getStoredAuth,
  clearStoredAuth,
} from '../services/authService';

const ROLE_STORAGE_KEY = 'frozen_food_azizah_active_role';
const STAFF_STORAGE_KEY = 'frozen_food_azizah_staff_list';

const DEFAULT_STAFF_LIST = [
  {
    id: 'staff-01',
    name: 'Ibu Ratna Wati',
    username: 'ratna.wati',
    email: 'ratna.wati@frozenazizah.id',
    password: '••••••••',
    role: 'owner',
    badge: 'Owner',
    status: 'ACTIVE',
    createdAt: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 'staff-02',
    name: 'Ahmad Hidayat',
    username: 'ahmad.hidayat',
    email: 'ahmad.hidayat@frozenazizah.id',
    password: '••••••••',
    role: 'staff',
    badge: 'Kasir',
    status: 'ACTIVE',
    createdAt: '2026-10-15T09:30:00.000Z',
  },
];

/**
 * Provider konteks otentikasi, sesi login, dan manajemen staf untuk Frozen Food Azizah.
 * Menyimpan role aktif dan daftar akun pegawai ke localStorage secara persisten
 * sehingga saat halaman di-refresh data sesi pengguna tidak hilang.
 */
export function AuthProvider({ children }) {
  // Sesi pengguna terautentikasi (dari API backend / cache lokal)
  const [currentUser, setCurrentUser] = useState(() => getStoredAuth()?.user || null);

  // Role aktif saat ini (disimpan persisten di localStorage)
  const [currentRole, setCurrentRole] = useState(() => {
    const stored = getStoredAuth();
    if (stored?.user?.role) return stored.user.role;
    const saved = localStorage.getItem(ROLE_STORAGE_KEY);
    return saved && MOCK_ROLES[saved.toUpperCase()] ? saved : 'public';
  });

  // Sinkronkan dan verifikasi token aktif dengan backend saat aplikasi dimuat
  useEffect(() => {
    const stored = getStoredAuth();
    if (stored?.token) {
      getMeApi()
        .then((user) => {
          setCurrentUser(user);
          setCurrentRole(user.role);
        })
        .catch((err) => {
          // Jika backend offline atau token tidak valid
          console.warn('Verifikasi token backend:', err.message);
          if (stored.user?.role) {
            setCurrentUser(stored.user);
            setCurrentRole(stored.user.role);
          } else {
            clearStoredAuth();
            setCurrentRole('public');
            setCurrentUser(null);
          }
        });
    }
  }, []);

  // Daftar akun pegawai & kasir
  const [staffList, setStaffList] = useState(() => {
    try {
      const saved = localStorage.getItem(STAFF_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback
    }
    return DEFAULT_STAFF_LIST;
  });

  // State global untuk modal Kelola Kasir (hanya Owner)
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);

  // State global untuk modal Pengaturan (Owner & Kasir terpisah)
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // State global untuk modal Panduan Pengguna UMKM (User Guide)
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Buka panduan otomatis sekali saja saat pengguna pertama kali masuk dashboard
  useEffect(() => {
    if (currentRole === 'owner' || currentRole === 'staff') {
      const guideKey = `frozen_food_azizah_guide_seen_${currentRole}`;
      const hasSeen = localStorage.getItem(guideKey);
      if (!hasSeen) {
        const timer = setTimeout(() => {
          setIsGuideOpen(true);
        }, 600);
        return () => clearTimeout(timer);
      }
    }
  }, [currentRole]);

  useEffect(() => {
    localStorage.setItem(ROLE_STORAGE_KEY, currentRole);
  }, [currentRole]);

  useEffect(() => {
    localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(staffList));
  }, [staffList]);

  // Data profil user aktif disinkronkan dengan data sesi login backend atau fallback lokal
  const activeUser = currentUser || (() => {
    if (currentRole === 'owner') {
      const found = staffList.find((s) => s.role === 'owner');
      return found ? { ...MOCK_ROLES.OWNER, ...found } : MOCK_ROLES.OWNER;
    }
    if (currentRole === 'staff') {
      const found = staffList.find((s) => s.role === 'staff');
      return found ? { ...MOCK_ROLES.STAFF, ...found } : MOCK_ROLES.STAFF;
    }
    return MOCK_ROLES.PUBLIC;
  })();

  const switchRole = (roleName) => {
    if (['owner', 'staff', 'public'].includes(roleName)) {
      setCurrentRole(roleName);
    }
  };

  /**
   * Login resmi menghubungkan kredensial ke REST API backend Express (/api/v1/auth/login).
   * @param {{ username: string, password: string }} credentials
   * @returns {Promise<object>} Objek profil pengguna yang berhasil login
   */
  const login = async ({ username, password }) => {
    const res = await loginApi(username, password);
    setCurrentUser(res.user);
    setCurrentRole(res.user.role);
    return res.user;
  };

  const loginAs = (roleName) => {
    if (roleName === 'public') {
      logout();
      return;
    }
    const target = staffList.find((s) => s.role === roleName) || (
      roleName === 'owner' ? MOCK_ROLES.OWNER : MOCK_ROLES.STAFF
    );
    setCurrentUser(target);
    setCurrentRole(roleName);
  };

  const logout = () => {
    logoutApi();
    setCurrentUser(null);
    setCurrentRole('public');
  };

  // Tambah akun kasir baru
  const addStaff = ({ name, username, email, password, role = 'staff' }) => {
    const newStaff = {
      id: `staff-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      username: username ? username.trim() : email.split('@')[0],
      email: email.trim(),
      password: password || 'kasir123',
      role,
      badge: role === 'owner' ? 'Owner' : 'Kasir',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    setStaffList((prev) => [...prev, newStaff]);
    return newStaff;
  };

  // Ubah akun kasir (Username, Nama, dan Sandi Baru)
  const updateStaff = (id, updatedFields) => {
    setStaffList((prev) =>
      prev.map((staff) => {
        if (staff.id === id) {
          return {
            ...staff,
            ...updatedFields,
            badge: (updatedFields.role || staff.role) === 'owner' ? 'Owner' : 'Kasir',
          };
        }
        return staff;
      })
    );
  };

  // Toggle status aktif / nonaktif kasir
  const toggleStaffStatus = (id) => {
    setStaffList((prev) =>
      prev.map((staff) => {
        if (staff.id === id) {
          if (staff.role === 'owner') return staff;
          const nextStatus = staff.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
          return { ...staff, status: nextStatus };
        }
        return staff;
      })
    );
  };

  // Hapus akun kasir
  const deleteStaff = (id) => {
    setStaffList((prev) => prev.filter((s) => s.id !== id || s.role === 'owner'));
  };

  const openStaffManagement = () => setIsStaffModalOpen(true);
  const closeStaffManagement = () => setIsStaffModalOpen(false);

  const openSettings = () => setIsSettingsModalOpen(true);
  const closeSettings = () => setIsSettingsModalOpen(false);

  const openGuide = () => setIsGuideOpen(true);
  const closeGuide = () => setIsGuideOpen(false);

  const isOwner = currentRole === 'owner';
  const isStaff = currentRole === 'staff';
  const isPublic = currentRole === 'public';
  const isAuthenticated = currentRole === 'owner' || currentRole === 'staff';

  const value = {
    currentRole,
    activeUser,
    currentUser,
    isOwner,
    isStaff,
    isPublic,
    isAuthenticated,
    staffList,
    isStaffModalOpen,
    isSettingsModalOpen,
    isGuideOpen,
    openGuide,
    closeGuide,
    switchRole,
    login,
    loginAs,
    logout,
    addStaff,
    updateStaff,
    toggleStaffStatus,
    deleteStaff,
    openStaffManagement,
    closeStaffManagement,
    openSettings,
    closeSettings,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
