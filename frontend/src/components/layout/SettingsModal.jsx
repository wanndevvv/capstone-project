import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { useAuth } from '../../context/useAuth';
import { STORE_PROFILE } from '../../data/mockData';
import {
  getReceiptSettings,
  saveReceiptSettings,
} from '../../utils/receiptSettings';
import { ReceiptModal } from './ReceiptModal';
import { apiClient } from '../../services/api';
import { getStoreProfileApi, updateStoreProfileApi } from '../../services/storeProfileService';
import {
  Store,
  Printer,
  Lock,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  User,
  Check,
} from 'lucide-react';

const STORE_SETTINGS_KEY = 'frozen_food_azizah_store_settings';
const DEFAULT_STORE_SETTINGS = {
  name: STORE_PROFILE.name,
  address: STORE_PROFILE.address,
  phone: STORE_PROFILE.phone,
  operatingHours: '07:30 - 21:00 WITA',
  announcement: 'Pilihan makanan beku higienis terpercaya di Kapuas Kuala',
};

/**
 * Modal Pengaturan Terpisah untuk Owner dan Kasir (FR-SET-01).
 * - Owner: Pengaturan Profil Toko, Keamanan Owner, & Manajemen Penyimpanan Lokal.
 * - Kasir: Pengaturan Profil Kasir, Ganti Sandi Pribadi, & Printer Struk Kasir.
 * Seluruh data pengaturan tersimpan persisten di localStorage.
 */
export function SettingsModal({ isOpen, onClose }) {
  const { isOwner, activeUser, updateStaff } = useAuth();

  // Tab aktif
  const [activeTab, setActiveTab] = useState(isOwner ? 'store' : 'cashierProfile');
  const [saveSuccess, setSaveSuccess] = useState('');

  // ==========================================
  // STATE PENGATURAN TOKO (KHUSUS OWNER)
  // ==========================================
  const [storeSettings, setStoreSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORE_SETTINGS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Fallback
    }
    return DEFAULT_STORE_SETTINGS;
  });

  // State Ubah Sandi Owner
  const [ownerPasswordForm, setOwnerPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // State Ubah Sandi Kasir Sendiri
  const [cashierPasswordForm, setCashierPasswordForm] = useState({
    name: activeUser?.name || 'Ahmad Hidayat',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // State status proses ganti kata sandi
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordChangeSuccessData, setPasswordChangeSuccessData] = useState(null);

  // State Pengaturan Kasir & Struk Thermal
  const [cashierSettings, setCashierSettings] = useState(getReceiptSettings);
  const [isTestPrintOpen, setIsTestPrintOpen] = useState(false);

  // Perbarui preferensi saat modal dibuka
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      setCashierSettings(getReceiptSettings());
      setPasswordError('');
      getStoreProfileApi().then((profile) => {
        if (profile && profile.name) {
          setStoreSettings((prev) => ({
            ...prev,
            name: profile.name,
            address: profile.address,
            phone: profile.phone,
            operatingHours: profile.operatingHours,
          }));
        }
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [isOpen]);

  // Handler Simpan Pengaturan Printer Kasir
  const handleSaveCashierSettings = (e) => {
    e.preventDefault();
    saveReceiptSettings(cashierSettings);
    triggerSuccess('Pengaturan printer struk berhasil disimpan!');
  };

  // Sampel transaksi untuk uji cetak struk (memoized)
  const sampleTestTransaction = React.useMemo(() => ({
    id: 'TRX-UJI-CETAK-01',
    date: '2026-11-06T14:30:00.000Z',
    cashierName: activeUser?.name || 'Kasir Toko',
    paymentMethod: 'TUNAI',
    cashGiven: 100000,
    totalAmount: 83000,
    change: 17000,
    status: 'SUKSES',
    items: [
      { name: 'Kanzler Crispy Chicken Nugget', qty: 1, price: 48000, subtotal: 48000 },
      { name: 'Dimsum Ayam Udang Premium', qty: 1, price: 35000, subtotal: 35000 },
    ],
  }), [activeUser?.name]);

  // Sinkronkan tab default saat modal dibuka atau role berubah
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveTab(isOwner ? 'store' : 'cashierProfile');
      setPasswordError('');
    }, 0);
    return () => clearTimeout(timer);
  }, [isOwner, isOpen]);

  // Tampilkan notifikasi simpan berhasil
  const triggerSuccess = (msg) => {
    setSaveSuccess(msg);
    setPasswordError('');
    setTimeout(() => setSaveSuccess(''), 3500);
  };

  // Handler Simpan Pengaturan Toko (Owner)
  const handleSaveStoreSettings = async (e) => {
    e.preventDefault();
    localStorage.setItem(STORE_SETTINGS_KEY, JSON.stringify(storeSettings));
    try {
      await updateStoreProfileApi(storeSettings);
    } catch (err) {
      console.info('Gagal sinkron profil toko ke backend:', err.message);
    }
    triggerSuccess('Pengaturan profil toko berhasil diperbarui!');
  };

  // Handler Simpan Sandi Owner (Terhubung ke REST API Backend & Database PostgreSQL)
  const handleSaveOwnerPassword = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (ownerPasswordForm.newPassword !== ownerPasswordForm.confirmPassword) {
      setPasswordError('Konfirmasi kata sandi baru tidak cocok!');
      return;
    }

    if (ownerPasswordForm.newPassword.trim().length < 4) {
      setPasswordError('Kata sandi baru minimal 4 karakter!');
      return;
    }

    setPasswordLoading(true);

    try {
      const res = await apiClient.put('/auth/change-password', {
        currentPassword: ownerPasswordForm.currentPassword,
        newPassword: ownerPasswordForm.newPassword.trim(),
      });

      if (res.data?.success) {
        triggerSuccess('Kata sandi Owner berhasil diperbarui di database!');
        setOwnerPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setPasswordChangeSuccessData({
          role: 'Owner',
          name: activeUser?.name || 'Ibu Ratna Wati',
          message: 'Kata sandi akun Owner telah berhasil diperbarui dan aktif di database.',
        });
      } else {
        setPasswordError(res.data?.error?.message || 'Gagal memperbarui kata sandi Owner');
      }
    } catch (err) {
      const backendMsg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Gagal memperbarui kata sandi Owner di database';
      setPasswordError(backendMsg);
    } finally {
      setPasswordLoading(false);
    }
  };

  // Handler Simpan Profil / Sandi Kasir Sendiri
  const handleSaveCashierProfile = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (cashierPasswordForm.newPassword) {
      if (cashierPasswordForm.newPassword !== cashierPasswordForm.confirmPassword) {
        setPasswordError('Konfirmasi kata sandi baru tidak cocok!');
        return;
      }
      if (cashierPasswordForm.newPassword.trim().length < 4) {
        setPasswordError('Kata sandi baru minimal 4 karakter!');
        return;
      }
    }

    setPasswordLoading(true);

    try {
      // 1. Jika ada kata sandi baru dan kasir mengisi kata sandi saat ini, ubah via /auth/change-password
      if (cashierPasswordForm.newPassword && cashierPasswordForm.currentPassword) {
        await apiClient.put('/auth/change-password', {
          currentPassword: cashierPasswordForm.currentPassword,
          newPassword: cashierPasswordForm.newPassword.trim(),
        });
      }

      // 2. Perbarui profil kasir melalui fungsi updateStaff konteks
      if (activeUser?.id && updateStaff) {
        await updateStaff(activeUser.id, {
          name: cashierPasswordForm.name,
          ...(cashierPasswordForm.newPassword ? { password: cashierPasswordForm.newPassword.trim() } : {}),
        });
      }

      if (cashierPasswordForm.newPassword) {
        setPasswordChangeSuccessData({
          role: 'Kasir',
          name: cashierPasswordForm.name || activeUser?.name || 'Kasir',
          message: 'Kata sandi akun Kasir telah berhasil diperbarui dan aktif.',
        });
      }

      triggerSuccess('Profil dan kata sandi kasir berhasil diperbarui!');
      setCashierPasswordForm((prev) => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }));
    } catch (err) {
      const backendMsg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Gagal memperbarui profil kasir';
      setPasswordError(backendMsg);
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={isOwner ? 'Pengaturan Toko & Pemilik (Owner)' : 'Pengaturan Akun Kasir (POS)'}
      >
      <div className="space-y-4">
        {/* Pesan Sukses Simpan */}
        {saveSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}

        {/* Tab Pilihan Pengaturan Terpisah */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-700 overflow-x-auto text-xs w-full">
          {isOwner ? (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('store')}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap ${
                  activeTab === 'store'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Store className="w-3.5 h-3.5 text-blue-600" />
                <span>Profil Toko</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('security')}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap ${
                  activeTab === 'security'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Lock className="w-3.5 h-3.5 text-purple-600" />
                <span>Keamanan Sandi</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('printer')}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap ${
                  activeTab === 'printer'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Printer className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Printer Struk</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('cashierProfile')}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap ${
                  activeTab === 'cashierProfile'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5 text-emerald-600" />
                <span>Profil & Sandi Kasir</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('printer')}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap ${
                  activeTab === 'printer'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Printer className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Printer Struk & POS</span>
                <span className="text-[9px] px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 rounded-full font-bold ml-0.5 border border-emerald-200 dark:border-emerald-800/80">
                  Aktif
                </span>
              </button>
            </>
          )}
        </div>

        {/* ========================================================= */}
        {/* TAB 1 (OWNER): PROFIL TOKO & OPERASIONAL                  */}
        {/* ========================================================= */}
        {isOwner && activeTab === 'store' && (
          <form onSubmit={handleSaveStoreSettings} className="space-y-3.5 text-xs">
            <Input
              label="Nama Gerai Toko"
              value={storeSettings.name}
              onChange={(e) => setStoreSettings({ ...storeSettings, name: e.target.value })}
              required
            />

            <Input
              label="Alamat Gerai Resmi"
              value={storeSettings.address}
              onChange={(e) => setStoreSettings({ ...storeSettings, address: e.target.value })}
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Nomor WhatsApp Toko"
                value={storeSettings.phone}
                onChange={(e) => setStoreSettings({ ...storeSettings, phone: e.target.value })}
                required
              />

              <Input
                label="Jam Buka Operasional"
                value={storeSettings.operatingHours}
                onChange={(e) => setStoreSettings({ ...storeSettings, operatingHours: e.target.value })}
              />
            </div>

            <Input
              label="Pesan Sambutan / Pengumuman"
              value={storeSettings.announcement}
              onChange={(e) => setStoreSettings({ ...storeSettings, announcement: e.target.value })}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button variant="secondary" type="button" onClick={onClose}>
                Tutup
              </Button>
              <Button type="submit">Simpan Profil Toko</Button>
            </div>
          </form>
        )}

        {/* ========================================================= */}
        {/* TAB 2 (OWNER): KEAMANAN SANDI OWNER                       */}
        {/* ========================================================= */}
        {isOwner && activeTab === 'security' && (
          <form onSubmit={handleSaveOwnerPassword} className="space-y-3.5 text-xs">
            {passwordError && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <span className="font-semibold">{passwordError}</span>
              </div>
            )}

            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 text-blue-800 dark:text-blue-300 text-[11px] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Akun Pemilik Utama memiliki wewenang penuh atas laporan dan akun staf.</span>
            </div>

            <Input
              label="Kata Sandi Saat Ini"
              type="password"
              placeholder="••••••••"
              value={ownerPasswordForm.currentPassword}
              onChange={(e) => setOwnerPasswordForm({ ...ownerPasswordForm, currentPassword: e.target.value })}
              required
            />

            <Input
              label="Kata Sandi Baru"
              type="password"
              placeholder="Minimal 4 karakter"
              value={ownerPasswordForm.newPassword}
              onChange={(e) => setOwnerPasswordForm({ ...ownerPasswordForm, newPassword: e.target.value })}
              required
            />

            <Input
              label="Ulangi Kata Sandi Baru"
              type="password"
              placeholder="Ketik ulang kata sandi baru"
              value={ownerPasswordForm.confirmPassword}
              onChange={(e) => setOwnerPasswordForm({ ...ownerPasswordForm, confirmPassword: e.target.value })}
              required
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button variant="secondary" type="button" onClick={onClose} disabled={passwordLoading}>
                Batal
              </Button>
              <Button type="submit" disabled={passwordLoading}>
                {passwordLoading ? 'Menyimpan...' : 'Ubah Sandi Owner'}
              </Button>
            </div>
          </form>
        )}

        {/* ========================================================= */}
        {/* TAB KASIR 1: PROFIL & SANDI KASIR SENDIRI                 */}
        {/* ========================================================= */}
        {!isOwner && activeTab === 'cashierProfile' && (
          <form onSubmit={handleSaveCashierProfile} className="space-y-3.5 text-xs">
            {passwordError && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <span className="font-semibold">{passwordError}</span>
              </div>
            )}

            <Input
              label="Nama Lengkap Kasir"
              value={cashierPasswordForm.name}
              onChange={(e) => setCashierPasswordForm({ ...cashierPasswordForm, name: e.target.value })}
              required
            />

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
              <div>Username Login: <strong className="text-slate-900 dark:text-slate-100">{activeUser?.username || 'kasir'}</strong></div>
              <div>Peran Sistem: <Badge variant="secondary">Kasir Operasional</Badge></div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="block font-bold text-slate-900 dark:text-white mb-2">Ubah Kata Sandi Pribadi (Opsional)</span>

              <div className="space-y-3">
                <Input
                  label="Kata Sandi Saat Ini (Lama)"
                  type="password"
                  placeholder="Ketik kata sandi saat ini"
                  value={cashierPasswordForm.currentPassword}
                  onChange={(e) => setCashierPasswordForm({ ...cashierPasswordForm, currentPassword: e.target.value })}
                />

                <Input
                  label="Kata Sandi Baru"
                  type="password"
                  placeholder="Isi jika ingin mengganti sandi akun"
                  value={cashierPasswordForm.newPassword}
                  onChange={(e) => setCashierPasswordForm({ ...cashierPasswordForm, newPassword: e.target.value })}
                />

                {cashierPasswordForm.newPassword && (
                  <Input
                    label="Konfirmasi Kata Sandi Baru"
                    type="password"
                    placeholder="Ketik ulang kata sandi baru"
                    value={cashierPasswordForm.confirmPassword}
                    onChange={(e) => setCashierPasswordForm({ ...cashierPasswordForm, confirmPassword: e.target.value })}
                    required
                  />
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button variant="secondary" type="button" onClick={onClose} disabled={passwordLoading}>
                Batal
              </Button>
              <Button type="submit" disabled={passwordLoading}>
                {passwordLoading ? 'Menyimpan...' : 'Simpan Profil Kasir'}
              </Button>
            </div>
          </form>
        )}

        {/* ========================================================= */}
        {/* TAB PRINTER STRUK & PREFERENSI POS (KASIR & OWNER)        */}
        {/* ========================================================= */}
        {activeTab === 'printer' && (
          <form onSubmit={handleSaveCashierSettings} className="space-y-4 text-xs">
            {/* Header info */}
            <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900/60 flex items-start gap-3 text-blue-950 dark:text-blue-200">
              <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0 mt-0.5">
                <Printer className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <div className="font-bold text-xs flex items-center gap-1.5">
                  <span>Printer Struk Thermal Siap Digunakan</span>
                  <Badge variant="success">Aktif</Badge>
                </div>
                <p className="text-[11px] text-blue-800 dark:text-blue-300 leading-relaxed">
                  Konfigurasikan format struk fisik untuk printer Bluetooth/USB kasir atau cetak via peramban (PDF).
                </p>
              </div>
            </div>

            {/* Pilihan Ukuran Kertas */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-800 dark:text-slate-200">
                Pilih Ukuran Kertas Thermal:
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCashierSettings({ ...cashierSettings, paperWidth: '58mm' })}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    cashierSettings.paperWidth === '58mm'
                      ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/60 ring-2 ring-blue-500/20'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">58 mm (Mini POS)</span>
                    {cashierSettings.paperWidth === '58mm' && (
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Printer Bluetooth saku / kasir portable hemat kertas.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setCashierSettings({ ...cashierSettings, paperWidth: '80mm' })}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    cashierSettings.paperWidth === '80mm'
                      ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/60 ring-2 ring-blue-500/20'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">80 mm (Standar POS)</span>
                    {cashierSettings.paperWidth === '80mm' && (
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Printer meja kasir gerai besar dengan teks lebih lega.
                  </div>
                </button>
              </div>
            </div>

            {/* Catatan Kaki Struk */}
            <div>
              <Input
                label="Catatan Kaki Struk (Receipt Footer)"
                value={cashierSettings.receiptFooter}
                onChange={(e) => setCashierSettings({ ...cashierSettings, receiptFooter: e.target.value })}
                helperText="Pesan ini akan tercetak di bagian terbawah struk kasir dan struk teks WhatsApp."
              />
            </div>

            {/* Checklist Opsi Otomatis */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(cashierSettings.autoPrintReceipt)}
                  onChange={(e) => setCashierSettings({ ...cashierSettings, autoPrintReceipt: e.target.checked })}
                  className="rounded text-blue-600 focus:ring-blue-500 mt-0.5"
                />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">
                    Buka dialog cetak otomatis saat transaksi kasir selesai
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Kasir tidak perlu mengklik tombol cetak manual setelah pembayaran diterima.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(cashierSettings.soundAlert)}
                  onChange={(e) => setCashierSettings({ ...cashierSettings, soundAlert: e.target.checked })}
                  className="rounded text-blue-600 focus:ring-blue-500 mt-0.5"
                />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">
                    Efek suara konfirmasi saat transaksi selesai
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Memutar nada notifikasi audio untuk memastikan pesanan sukses dicatat.
                  </span>
                </div>
              </label>
            </div>

            {/* Tombol Cetak Struk Kasir & Simpan */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                type="button"
                icon={<Printer className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />}
                onClick={() => setIsTestPrintOpen(true)}
              >
                Cetak Struk Kasir
              </Button>

              <div className="flex gap-2">
                <Button variant="secondary" type="button" onClick={onClose}>
                  Tutup
                </Button>
                <Button type="submit">
                  Simpan Pengaturan Kasir
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </Modal>

    {/* Modal Uji Cetak Struk */}
    <ReceiptModal
      isOpen={isTestPrintOpen}
      onClose={() => setIsTestPrintOpen(false)}
      transaction={sampleTestTransaction}
    />

    {/* Modal Sukses Ganti Sandi Akun Sendiri (Anti-AI Slop) */}
    <Modal
      isOpen={Boolean(passwordChangeSuccessData)}
      onClose={() => setPasswordChangeSuccessData(null)}
      title="Kata Sandi Berhasil Diperbarui"
      footer={
        <div className="flex items-center justify-end w-full">
          <Button size="sm" onClick={() => setPasswordChangeSuccessData(null)}>
            Selesai
          </Button>
        </div>
      }
    >
      {passwordChangeSuccessData && (
        <div className="space-y-4 py-2 text-center text-xs">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Kata Sandi Akun Berhasil Diperbarui
            </h3>
            <p className="text-slate-500 dark:text-slate-400">
              {passwordChangeSuccessData.message}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-left space-y-2">
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
              <span>Nama Akun:</span>
              <span className="font-bold text-slate-900 dark:text-white">{passwordChangeSuccessData.name}</span>
            </div>
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
              <span>Peran Sistem:</span>
              <Badge variant={passwordChangeSuccessData.role === 'Owner' ? 'warning' : 'info'}>
                {passwordChangeSuccessData.role}
              </Badge>
            </div>
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
              <span>Status Keamanan:</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">Tersimpan & Aktif</span>
            </div>
          </div>

          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-left">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span className="text-[11px] leading-tight font-medium">
              Gunakan kata sandi baru ini saat masuk ke sistem pada sesi berikutnya.
            </span>
          </div>
        </div>
      )}
    </Modal>

  </>
  );
}
