import React, { useState } from 'react';
import { useAuth } from '../../context/useAuth';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import {
  UserPlus,
  KeyRound,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  Edit2,
  UserCheck,
  UserX,
  Lock,
  Mail,
  User,
  AlertCircle,
  Loader2,
} from 'lucide-react';

/**
 * Modal Terpadu Manajemen Pegawai & Kasir Toko.
 * Fitur:
 * - Tambah akun kasir baru (menunggu respon backend database)
 * - Ubah username, nama, dan kata sandi kasir
 * - Toggle status akun (Aktif / Nonaktif)
 * - Hapus akun kasir dengan proteksi keamanan untuk owner
 * - Menampilkan seluruh akun Owner & Kasir langsung dari database PostgreSQL
 */
export function StaffManagementModal() {
  const {
    activeUser,
    staffList,
    isStaffModalOpen,
    closeStaffManagement,
    addStaff,
    updateStaff,
    toggleStaffStatus,
    deleteStaff,
  } = useAuth();

  const [isAddMode, setIsAddMode] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [staffToDelete, setStaffToDelete] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [passwordChangedStaff, setPasswordChangedStaff] = useState(null);

  // Form tambah kasir baru
  const [addForm, setAddForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
  });

  // Form edit kasir (ubah username & password)
  const [editForm, setEditForm] = useState({
    name: '',
    username: '',
    email: '',
    newPassword: '',
  });

  const handleCloseModal = () => {
    setErrorMessage('');
    closeStaffManagement();
  };

  const showNotification = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 3500);
  };

  // Handler Submit Tambah Kasir (Menunggu verifikasi backend database)
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!addForm.name.trim() || !addForm.email.trim()) return;

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await addStaff({
        name: addForm.name,
        username: addForm.username || addForm.email.split('@')[0],
        email: addForm.email,
        password: addForm.password || 'kasir123',
        role: 'staff',
      });

      setAddForm({ name: '', username: '', email: '', password: '' });
      setIsAddMode(false);
      showNotification(`Akun kasir baru "${addForm.name}" berhasil disimpan ke database.`);
    } catch (err) {
      const backendMsg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Gagal menyimpan akun kasir ke database. Pastikan koneksi database aktif.';
      setErrorMessage(backendMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handler Buka Form Edit Kasir
  const handleOpenEdit = (staff) => {
    setErrorMessage('');
    setEditingStaff(staff);
    setEditForm({
      name: staff.name,
      username: staff.username || staff.email.split('@')[0],
      email: staff.email,
      newPassword: '',
    });
  };

  // Handler Submit Edit Kasir (Menunggu verifikasi backend database)
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingStaff) return;

    setErrorMessage('');
    setIsSubmitting(true);

    const updates = {
      name: editForm.name.trim(),
      username: editForm.username.trim(),
      email: editForm.email.trim(),
    };

    const isPasswordChanged = Boolean(editForm.newPassword.trim());
    if (isPasswordChanged) {
      updates.password = editForm.newPassword.trim();
    }

    try {
      await updateStaff(editingStaff.id, updates);
      if (isPasswordChanged) {
        setPasswordChangedStaff({
          name: editForm.name.trim(),
          username: editForm.username.trim(),
        });
      } else {
        showNotification(`Perubahan akun "${editForm.name}" berhasil disimpan ke database.`);
      }
      setEditingStaff(null);
    } catch (err) {
      const backendMsg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Gagal memperbarui akun di database.';
      setErrorMessage(backendMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handler Toggle Status Kasir
  const handleToggleStaffStatus = async (staff) => {
    setErrorMessage('');
    try {
      await toggleStaffStatus(staff.id);
      showNotification(`Status akun kasir "${staff.name}" berhasil diperbarui.`);
    } catch (err) {
      const backendMsg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Gagal mengubah status akun kasir di database.';
      setErrorMessage(backendMsg);
    }
  };

  // Handler Buka Dialog Konfirmasi Hapus Kasir (Card UI Modern, Tanpa Alert)
  const handleDelete = (staff) => {
    if (staff.role === 'owner') return;
    setErrorMessage('');
    setStaffToDelete(staff);
  };

  const handleConfirmDeleteStaff = async () => {
    if (!staffToDelete) return;
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await deleteStaff(staffToDelete.id);
      showNotification(`Akun kasir "${staffToDelete.name}" telah berhasil dihapus dari sistem.`);
      setStaffToDelete(null);
    } catch (err) {
      const backendMsg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Gagal menghapus akun kasir di database.';
      setErrorMessage(backendMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isStaffModalOpen}
      onClose={handleCloseModal}
      title="Kelola Akun Pegawai & Kasir Toko"
      className="sm:max-w-2xl"
    >
      <div className="space-y-4 text-slate-800 dark:text-slate-200">
        {/* Notifikasi Sukses */}
        {successMessage && (
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Notifikasi Error (jika database offline / validasi backend ditolak) */}
        {errorMessage && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* MODE 1: FORM TAMBAH KASIR BARU */}
        {isAddMode && (
          <form
            onSubmit={handleAddSubmit}
            className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900/60 space-y-3"
          >
            <div className="flex items-center justify-between pb-1 border-b border-blue-100 dark:border-blue-900/60">
              <span className="text-xs font-bold text-blue-900 dark:text-blue-300">
                Pendaftaran Akun Kasir Baru
              </span>
              <button
                type="button"
                onClick={() => setIsAddMode(false)}
                className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-medium"
              >
                Batal
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Nama Lengkap Kasir"
                placeholder="Contoh: Siti Rahmah"
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                icon={<User className="w-3.5 h-3.5" />}
                required
              />

              <Input
                label="Username Login"
                placeholder="Contoh: siti.rahmah"
                value={addForm.username}
                onChange={(e) => setAddForm({ ...addForm, username: e.target.value })}
                icon={<UserCheck className="w-3.5 h-3.5" />}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Email Petugas"
                type="email"
                placeholder="siti@frozenazizah.id"
                value={addForm.email}
                onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                icon={<Mail className="w-3.5 h-3.5" />}
                required
              />

              <Input
                label="Kata Sandi Awal"
                type="password"
                placeholder="Minimal 6 karakter"
                value={addForm.password}
                onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                icon={<Lock className="w-3.5 h-3.5" />}
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => setIsAddMode(false)}
                className="rounded-xl text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                icon={isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold"
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan Akun Kasir'}
              </Button>
            </div>
          </form>
        )}

        {/* MODE 2: FORM EDIT KASIR (UBAH USERNAME & KATA SANDI) */}
        {editingStaff && (
          <form
            onSubmit={handleEditSubmit}
            className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/90 dark:border-amber-900/60 space-y-3"
          >
            <div className="flex items-center justify-between pb-1 border-b border-amber-100 dark:border-amber-900/60">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-300">
                <Edit2 className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                <span>Ubah Akun Kasir: {editingStaff.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-medium"
              >
                Tutup
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Nama Petugas"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                icon={<User className="w-3.5 h-3.5" />}
                required
              />

              <Input
                label="Username / ID Login"
                value={editForm.username}
                onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                icon={<UserCheck className="w-3.5 h-3.5" />}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Email Login"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                icon={<Mail className="w-3.5 h-3.5" />}
                required
              />

              <Input
                label="Ubah Kata Sandi Baru"
                type="password"
                placeholder="Kosongkan jika tidak diubah"
                value={editForm.newPassword}
                onChange={(e) => setEditForm({ ...editForm, newPassword: e.target.value })}
                icon={<KeyRound className="w-3.5 h-3.5" />}
              />
            </div>

            <p className="text-[11px] text-amber-800 dark:text-amber-300">
              *Masukkan kata sandi baru untuk mengganti password kasir, atau kosongkan bila sandi tetap.
            </p>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => setEditingStaff(null)}
                className="rounded-xl text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold"
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </div>
          </form>
        )}

        {/* BAGIAN 1: DAFTAR AKUN PEMILIK TOKO (OWNER) */}
        {(() => {
          const ownerAccounts = staffList.filter((s) => s.role === 'owner');
          if (ownerAccounts.length === 0) return null;

          return (
            <div className="p-3.5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider">
                  Akun Pemilik Toko (Owner • {ownerAccounts.length} Akun)
                </span>
                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-medium">
                  Dilindungi • Tidak Dapat Dihapus
                </span>
              </div>

              <div className="space-y-2.5">
                {ownerAccounts.map((ownerAccount) => {
                  const isCurrentOwner =
                    activeUser?.id === ownerAccount.id ||
                    (activeUser?.username && activeUser.username === ownerAccount.username);

                  return (
                    <div
                      key={ownerAccount.id || ownerAccount.username}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs pt-2 first:pt-0 border-t first:border-t-0 border-blue-100/80 dark:border-blue-900/40"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                          <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-900 dark:text-white truncate">
                              {ownerAccount.name}
                            </span>
                            <Badge variant="info" className="text-[10px] px-1.5 py-0.5">
                              Owner
                            </Badge>
                            {isCurrentOwner && (
                              <Badge variant="success" className="text-[10px] px-1.5 py-0.5">
                                Akun Aktif
                              </Badge>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5 truncate">
                            <span>
                              Username: <strong className="text-slate-700 dark:text-slate-300">{ownerAccount.username}</strong>
                            </span>
                            <span>•</span>
                            <span className="truncate">Email: {ownerAccount.email}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenEdit(ownerAccount)}
                          icon={<Edit2 className="w-3 h-3 text-slate-600 dark:text-slate-400" />}
                          className="rounded-xl text-[11px] h-8 px-2.5 font-medium bg-white dark:bg-slate-900"
                          title="Ubah sandi atau username Owner"
                        >
                          Ubah Sandi / Profil
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* HEADER DAFTAR KASIR TOKO */}
        {(() => {
          const cashierAccounts = staffList.filter((s) => s.role !== 'owner');

          return (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Daftar Akun Kasir Gerai ({cashierAccounts.length} Akun)
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Owner berwenang menambah kasir, mengganti kata sandi, dan menonaktifkan akun
                  </p>
                </div>

                {!isAddMode && !editingStaff && (
                  <Button
                    size="sm"
                    onClick={() => setIsAddMode(true)}
                    icon={<UserPlus className="w-3.5 h-3.5" />}
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shrink-0"
                  >
                    Tambah Kasir Baru
                  </Button>
                )}
              </div>

              {/* LIST AKUN KASIR */}
              <div className="space-y-2.5 max-h-64 overflow-y-auto overflow-x-hidden pr-1">
                {cashierAccounts.length === 0 ? (
                  <div className="p-6 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
                    <p className="font-semibold text-slate-700 dark:text-slate-300">Belum ada akun kasir tambahan.</p>
                    <p className="text-[11px] mt-0.5">Klik tombol "+ Tambah Kasir Baru" untuk mendaftarkan akun petugas kasir toko.</p>
                  </div>
                ) : (
                  cashierAccounts.map((staff) => {
                    const isActive = staff.status === 'ACTIVE';

                    return (
                      <div
                        key={staff.id}
                        className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-xs shrink-0">
                            {staff.name.slice(0, 2).toUpperCase()}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-900 dark:text-white truncate">
                                {staff.name}
                              </span>
                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0.5">
                                {staff.badge || 'Kasir'}
                              </Badge>
                              <Badge variant={isActive ? 'success' : 'danger'} className="text-[10px] px-1.5 py-0.5">
                                {isActive ? 'Aktif' : 'Nonaktif'}
                              </Badge>
                            </div>

                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5 truncate">
                              <span>
                                Username: <strong className="text-slate-700 dark:text-slate-300">{staff.username || staff.email.split('@')[0]}</strong>
                              </span>
                              <span>•</span>
                              <span className="truncate">Email: {staff.email}</span>
                            </div>
                          </div>
                        </div>

                        {/* Aksi Baris Akun Kasir */}
                        <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800 w-full sm:w-auto justify-end">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenEdit(staff)}
                            icon={<Edit2 className="w-3 h-3 text-slate-600 dark:text-slate-400" />}
                            className="rounded-xl text-[11px] h-8 px-2.5 font-medium"
                            title="Ubah username, nama, atau kata sandi kasir"
                          >
                            Ubah
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggleStaffStatus(staff)}
                            icon={
                              isActive ? (
                                <UserX className="w-3 h-3 text-amber-600" />
                              ) : (
                                <UserCheck className="w-3 h-3 text-emerald-600" />
                              )
                            }
                            className="rounded-xl text-[11px] h-8 px-2.5 font-medium"
                            title={isActive ? 'Nonaktifkan akun kasir' : 'Aktifkan akun kasir'}
                          >
                            {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </Button>

                          <button
                            type="button"
                            onClick={() => handleDelete(staff)}
                            className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-200 dark:hover:border-rose-900 flex items-center justify-center transition-colors shrink-0"
                            title="Hapus akun kasir"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })()}

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>*Perubahan username dan sandi kasir langsung aktif dan tersimpan persisten.</span>
          <Button size="sm" variant="outline" onClick={handleCloseModal} className="rounded-xl text-xs">
            Tutup
          </Button>
        </div>
      </div>

      {/* MODAL KONFIRMASI HAPUS KASIR (CARD UI MODERN) */}
      <Modal
        isOpen={Boolean(staffToDelete)}
        onClose={() => setStaffToDelete(null)}
        title="Konfirmasi Hapus Akun Kasir"
      >
        {staffToDelete && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-900 dark:text-rose-200 text-xs flex items-start gap-3">
              <Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Apakah Anda yakin ingin menghapus akun kasir ini?</p>
                <p className="mt-1 text-rose-800 dark:text-rose-300">
                  Akun <span className="font-semibold underline">{staffToDelete.name}</span> (Username: <strong>{staffToDelete.username}</strong>) akan dihapus secara permanen dari daftar akses gerai toko.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="secondary"
                disabled={isSubmitting}
                onClick={() => setStaffToDelete(null)}
                className="rounded-xl text-xs"
              >
                Batal
              </Button>
              <Button
                disabled={isSubmitting}
                onClick={handleConfirmDeleteStaff}
                className="bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl text-xs"
              >
                {isSubmitting ? 'Menghapus...' : 'Ya, Hapus Akun Kasir'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL SUKSES GANTI SANDI KASIR OLEH OWNER (ANTI-AI SLOP) */}
      <Modal
        isOpen={Boolean(passwordChangedStaff)}
        onClose={() => setPasswordChangedStaff(null)}
        title="Kata Sandi Kasir Berhasil Diperbarui"
        footer={
          <div className="flex items-center justify-end w-full">
            <Button size="sm" onClick={() => setPasswordChangedStaff(null)}>
              Selesai
            </Button>
          </div>
        }
      >
        {passwordChangedStaff && (
          <div className="space-y-4 py-2 text-center text-xs">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-emerald-600" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Kata Sandi Kasir Berhasil Diganti
              </h3>
              <p className="text-slate-500 dark:text-slate-400">
                Kredensial login kasir telah berhasil diperbarui dan aktif seketika.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-left space-y-2">
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Nama Petugas Kasir:</span>
                <span className="font-bold text-slate-900 dark:text-white">{passwordChangedStaff.name}</span>
              </div>
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Username:</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">@{passwordChangedStaff.username}</span>
              </div>
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Status Keamanan:</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">Tersinkronisasi & Aktif</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 text-center">
              Silakan berikan kata sandi baru ini kepada kasir bersangkutan untuk login berikutnya.
            </p>
          </div>
        )}
      </Modal>
    </Modal>
  );
}

