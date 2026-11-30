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
import { apiClient } from '../services/api';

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

  // Sinkronkan daftar kasir & pengguna dari REST API backend database
  useEffect(() => {
    let isMounted = true;
    async function fetchUsers() {
      try {
        const res = await apiClient.get('/users');
        if (isMounted && res.data && res.data.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
          const mapped = res.data.data.map((u) => {
            const roleLower = (u.role || 'STAFF').toLowerCase();
            const isOwnerRole = roleLower === 'owner';
            return {
              id: u.id,
              name: u.name,
              username: u.username,
              email: `${u.username}@frozenazizah.id`,
              role: roleLower,
              badge: isOwnerRole ? 'Owner' : 'Kasir',
              status: u.isActive ? 'ACTIVE' : 'INACTIVE',
              createdAt: u.createdAt,
            };
          });
          setStaffList(mapped);
        }
      } catch (err) {
        console.info('Endpoint users backend offline / menggunakan data lokal:', err.message);
      }
    }
    fetchUsers();
    return () => {
      isMounted = false;
    };
  }, []);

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
    try {
      const res = await loginApi(username, password);
      setCurrentUser(res.user);
      setCurrentRole(res.user.role);
      return res.user;
    } catch (err) {
      const msg = err.message || '';
      // Jika pesan error spesifik dari backend (seperti akun dinonaktifkan atau kredensial salah), lempar langsung
      if (msg.includes('dinonaktifkan') || msg.includes('Username atau password salah')) {
        throw err;
      }

      // Fallback jika backend offline: cek keanggotaan staff lokal
      const cleanUsername = username.trim().toLowerCase();
      const localAccount = staffList.find(
        (s) => (s.username || '').toLowerCase() === cleanUsername
      );
      if (localAccount) {
        if (localAccount.status === 'INACTIVE' || localAccount.isActive === false) {
          throw new Error(
            'Akun Anda telah dinonaktifkan oleh pemilik toko (Owner). Silakan hubungi Owner untuk mengaktifkan kembali akses kasir Anda.'
          );
        }
        if (localAccount.password && localAccount.password !== password) {
          throw new Error('Username atau password salah');
        }
        setCurrentUser(localAccount);
        setCurrentRole(localAccount.role);
        return localAccount;
      }
      throw err;
    }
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
    clearStoredAuth();
    localStorage.removeItem(ROLE_STORAGE_KEY);
    setCurrentUser(null);
    setCurrentRole('public');
  };

  // Tambah akun kasir baru
  const addStaff = async ({ name, username, email, password, role = 'staff' }) => {
    const cleanUsername = username ? username.trim().toLowerCase() : email.split('@')[0].toLowerCase();
    const newStaff = {
      id: `staff-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      username: cleanUsername,
      email: email.trim(),
      password: password || 'kasir123',
      role,
      badge: role === 'owner' ? 'Owner' : 'Kasir',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    setStaffList((prev) => [...prev, newStaff]);

    try {
      const res = await apiClient.post('/users', {
        name: name.trim(),
        username: cleanUsername,
        password: password || 'kasir123',
        role: role.toUpperCase(),
      });
      if (res.data?.success && res.data?.data?.id) {
        setStaffList((prev) =>
          prev.map((s) => (s.username === cleanUsername ? { ...s, id: res.data.data.id } : s))
        );
      }
    } catch (err) {
      console.info('Penyimpanan kasir backend offline / gagal:', err.message);
    }

    return newStaff;
  };

  // Ubah akun kasir (Username, Nama, dan Sandi Baru)
  const updateStaff = async (id, updatedFields) => {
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

    try {
      await apiClient.patch(`/users/${id}`, {
        name: updatedFields.name,
        username: updatedFields.username,
        password: updatedFields.password,
        role: updatedFields.role ? updatedFields.role.toUpperCase() : undefined,
      });
      if (updatedFields.password && String(updatedFields.password).trim().length > 0) {
        await apiClient.post(`/users/${id}/reset-password`, {
          newPassword: updatedFields.password,
        }).catch(() => {});
      }
    } catch (err) {
      console.info('Update kasir backend offline / gagal:', err.message);
    }
  };

  // Reset password kasir langsung (sesuai openapi.yaml: POST /users/{id}/reset-password)
  const resetStaffPassword = async (id, newPassword) => {
    try {
      await apiClient.post(`/users/${id}/reset-password`, { newPassword });
    } catch (err) {
      console.info('Reset password kasir backend offline / gagal:', err.message);
    }
  };

  // Toggle status aktif / nonaktif kasir
  const toggleStaffStatus = async (id) => {
    let nextStatus = 'ACTIVE';

    setStaffList((prev) =>
      prev.map((staff) => {
        if (staff.id === id) {
          if (staff.role === 'owner') return staff;
          nextStatus = staff.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
          return { ...staff, status: nextStatus };
        }
        return staff;
      })
    );

    try {
      await apiClient.patch(`/users/${id}`, {
        isActive: nextStatus === 'ACTIVE',
      });
    } catch (err) {
      console.info('Toggle status kasir backend offline / gagal:', err.message);
    }
  };

  // Hapus akun kasir
  const deleteStaff = async (id) => {
    setStaffList((prev) => prev.filter((s) => s.id !== id || s.role === 'owner'));

    try {
      await apiClient.delete(`/users/${id}`);
    } catch (err) {
      console.info('Hapus kasir backend offline / gagal:', err.message);
    }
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
    resetStaffPassword,
    toggleStaffStatus,
    deleteStaff,
    openStaffManagement,
    closeStaffManagement,
    openSettings,
    closeSettings,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
