import React, { useState, useEffect, useCallback } from 'react';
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

  // Daftar akun pegawai & kasir (diisi langsung dari database backend saat Owner login)
  const [staffList, setStaffList] = useState(() => {
    try {
      const saved = localStorage.getItem(STAFF_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Bersihkan entri mock lama ('staff-01', 'staff-02') agar tidak duplikat dengan database
        if (Array.isArray(parsed)) {
          return parsed.filter((s) => s.id !== 'staff-01' && s.id !== 'staff-02');
        }
      }
    } catch {
      // Fallback
    }
    return [];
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
          console.warn('Verifikasi token backend:', err.message);
          // Jika token kadaluwarsa / tidak valid (401/403), paksa logout agar login ulang dengan token baru
          if (err.status === 401 || err.status === 403) {
            clearStoredAuth();
            localStorage.removeItem(ROLE_STORAGE_KEY);
            setCurrentRole('public');
            setCurrentUser(null);
            return;
          }
          // Hanya fallback ke sesi tersimpan jika backend benar-benar offline (network error)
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

  // Dengarkan event token kadaluwarsa dari interceptor Axios
  useEffect(() => {
    const handleAuthExpired = () => {
      logoutApi();
      clearStoredAuth();
      localStorage.removeItem(ROLE_STORAGE_KEY);
      setCurrentUser(null);
      setCurrentRole('public');
      setStaffList([]);
    };

    window.addEventListener('auth:expired', handleAuthExpired);
    return () => window.removeEventListener('auth:expired', handleAuthExpired);
  }, []);

  // Fungsi sinkronisasi daftar kasir & pengguna langsung dari REST API backend database
  const refreshStaffList = useCallback(async () => {
    const stored = getStoredAuth();
    const activeRole = stored?.user?.role || currentRole;
    if (!stored?.token || activeRole !== 'owner') {
      return null;
    }

    try {
      const res = await apiClient.get('/users');
      if (res.data && res.data.success && Array.isArray(res.data.data)) {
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
        return mapped;
      }
    } catch (err) {
      console.info('Endpoint users backend offline / menggunakan data lokal:', err.message);
    }
    return null;
  }, [currentRole]);

  // Sinkronkan daftar akun pegawai setiap kali Owner masuk
  useEffect(() => {
    let isMounted = true;
    async function syncUsers() {
      const stored = getStoredAuth();
      const activeRole = stored?.user?.role || currentRole;
      if (!stored?.token || activeRole !== 'owner') return;
      try {
        const res = await apiClient.get('/users');
        if (isMounted && res.data && res.data.success && Array.isArray(res.data.data)) {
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
    syncUsers();
    return () => {
      isMounted = false;
    };
  }, [currentRole, currentUser?.id]);

  // State global untuk modal Kelola Kasir (hanya Owner)
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);

  // Segarkan daftar pegawai dari database setiap kali modal Kelola Kasir dibuka
  const openStaffManagement = () => {
    setIsStaffModalOpen(true);
    if (currentRole === 'owner') {
      refreshStaffList();
    }
  };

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
    setStaffList([]);
  };

  // Tambah akun kasir baru (Menunggu respon resmi backend database sebelum memperbarui UI)
  const addStaff = async ({ name, username, email, password, role = 'staff' }) => {
    const cleanUsername = username ? username.trim().toLowerCase() : email.split('@')[0].toLowerCase();

    try {
      const res = await apiClient.post('/users', {
        name: name.trim(),
        username: cleanUsername,
        password: password || 'kasir123',
        role: role.toUpperCase(),
      });

      if (res.data?.success && res.data?.data) {
        const serverUser = res.data.data;
        const roleLower = (serverUser.role || role).toLowerCase();
        const createdStaff = {
          id: serverUser.id,
          name: serverUser.name || name.trim(),
          username: serverUser.username || cleanUsername,
          email: email.trim(),
          role: roleLower,
          badge: roleLower === 'owner' ? 'Owner' : 'Kasir',
          status: serverUser.isActive ? 'ACTIVE' : 'INACTIVE',
          createdAt: serverUser.createdAt || new Date().toISOString(),
        };

        setStaffList((prev) => [...prev, createdStaff]);
        return createdStaff;
      }

      throw new Error(res.data?.error?.message || 'Gagal menambahkan pegawai di database server');
    } catch (err) {
      console.warn('Penyimpanan kasir backend gagal:', err.message);
      throw err;
    }
  };

  // Ubah akun kasir (Username, Nama, dan Sandi Baru - menunggu respon resmi backend)
  const updateStaff = async (id, updatedFields) => {
    try {
      const isDbId = id && !String(id).startsWith('staff-');
      if (isDbId) {
        await apiClient.patch(`/users/${id}`, {
          name: updatedFields.name,
          username: updatedFields.username,
          password: updatedFields.password,
          role: updatedFields.role ? updatedFields.role.toUpperCase() : undefined,
        });

        if (updatedFields.password && String(updatedFields.password).trim().length > 0) {
          await apiClient.post(`/users/${id}/reset-password`, {
            newPassword: updatedFields.password,
          });
        }
      }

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

      return true;
    } catch (err) {
      console.warn('Update kasir backend gagal:', err.message);
      throw err;
    }
  };

  // Reset password kasir langsung (sesuai openapi.yaml: POST /users/{id}/reset-password)
  const resetStaffPassword = async (id, newPassword) => {
    try {
      await apiClient.post(`/users/${id}/reset-password`, { newPassword });
      return true;
    } catch (err) {
      console.warn('Reset password kasir backend gagal:', err.message);
      throw err;
    }
  };

  // Toggle status aktif / nonaktif kasir (Menunggu respon resmi backend)
  const toggleStaffStatus = async (id) => {
    const target = staffList.find((s) => s.id === id);
    if (!target || target.role === 'owner') return;

    const nextStatus = target.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const isDbId = id && !String(id).startsWith('staff-');

    try {
      if (isDbId) {
        await apiClient.patch(`/users/${id}`, {
          isActive: nextStatus === 'ACTIVE',
        });
      }

      setStaffList((prev) =>
        prev.map((staff) => (staff.id === id ? { ...staff, status: nextStatus } : staff))
      );
      return nextStatus;
    } catch (err) {
      console.warn('Toggle status kasir backend gagal:', err.message);
      throw err;
    }
  };

  // Hapus akun kasir (Menunggu respon resmi backend)
  const deleteStaff = async (id) => {
    const target = staffList.find((s) => s.id === id);
    if (!target || target.role === 'owner') return;

    const isDbId = id && !String(id).startsWith('staff-');

    try {
      if (isDbId) {
        await apiClient.delete(`/users/${id}`);
      }

      setStaffList((prev) => prev.filter((s) => s.id !== id));
      return true;
    } catch (err) {
      console.warn('Hapus kasir backend gagal:', err.message);
      throw err;
    }
  };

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
    refreshStaffList,
    openStaffManagement,
    closeStaffManagement,
    openSettings,
    closeSettings,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
