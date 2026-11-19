const bcrypt = require('bcrypt');
const prisma = require('../config/db');

/**
 * Controller Manajemen Pengguna & Kasir Toko Frozen Food Azizah.
 * Mengelola pendaftaran kasir, perubahan status aktif/nonaktif,
 * reset kata sandi kasir, dan penghapusan akun kasir di database.
 */

/**
 * 1. Ambil Daftar Seluruh Pengguna / Pegawai
 * GET /api/v1/users
 * Akses: Khusus OWNER
 */
const getAllUsers = async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 2. Tambah Pegawai Baru
 * POST /api/v1/users
 * Akses: Khusus OWNER
 */
const createUser = async (req, res, next) => {
  try {
    const { name, username, password, role = 'STAFF' } = req.body;

    const cleanUsername = username.trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { username: cleanUsername },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'USERNAME_EXISTS',
          message: `Username '${cleanUsername}' sudah digunakan`,
        },
      });
    }

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const newUser = await prisma.user.create({
      data: {
        name: name.trim(),
        username: cleanUsername,
        passwordHash,
        role: role.toUpperCase() === 'OWNER' ? 'OWNER' : 'STAFF',
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Pegawai baru berhasil ditambahkan',
      data: newUser,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 3. Ubah Data atau Status Aktif Pegawai
 * PUT / PATCH /api/v1/users/:id
 * Akses: Khusus OWNER
 */
const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, username, password, role, isActive } = req.body;

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Pengguna tidak ditemukan' },
      });
    }

    const updateData = {};

    if (name !== undefined) updateData.name = name.trim();

    if (username !== undefined) {
      const cleanUsername = username.trim().toLowerCase();
      if (cleanUsername !== user.username) {
        const duplicate = await prisma.user.findUnique({ where: { username: cleanUsername } });
        if (duplicate) {
          return res.status(400).json({
            success: false,
            error: { code: 'USERNAME_EXISTS', message: 'Username sudah digunakan oleh akun lain' },
          });
        }
        updateData.username = cleanUsername;
      }
    }

    if (isActive !== undefined) {
      // Akun owner utama tidak boleh dinonaktifkan
      if (user.role === 'OWNER' && isActive === false) {
        return res.status(400).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Akun pemilik (Owner) tidak dapat dinonaktifkan' },
        });
      }
      updateData.isActive = Boolean(isActive);
    }

    if (role !== undefined && ['OWNER', 'STAFF'].includes(role.toUpperCase())) {
      updateData.role = role.toUpperCase();
    }

    if (password && String(password).trim().length > 0) {
      updateData.passwordHash = await bcrypt.hash(password, 10);
    }

    // Jika ingin mengubah username, pastikan belum dipakai orang lain
    if (username !== undefined && username !== user.username) {
      const existing = await prisma.user.findUnique({
        where: { username },
      });
      if (existing) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'USERNAME_EXISTS',
            message: `Username '${username}' sudah digunakan`,
          },
        });
      }
      updateData.username = username;
    }

    // Jika ingin memperbarui password pegawai secara langsung
    if (password !== undefined && password.trim() !== '') {
      const saltRounds = 10;
      updateData.passwordHash = await bcrypt.hash(password, saltRounds);
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Data pegawai berhasil diperbarui',
      data: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 4. Hapus Akun Pegawai oleh Owner
 * DELETE /api/v1/users/:id
 * Akses: Khusus OWNER
 */
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Pengguna tidak ditemukan' },
      });
    }

    if (user.role === 'OWNER') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Akun pemilik (Owner) tidak dapat dihapus' },
      });
    }

    await prisma.user.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: `Akun pegawai '${user.name}' berhasil dihapus dari database`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 5. Reset Kata Sandi Pegawai oleh Owner
 * POST /api/v1/users/:id/reset-password
 * Akses: Khusus OWNER
 */
const resetPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Pengguna tidak ditemukan' },
      });
    }

    const saltRounds = 10;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    await prisma.user.update({
      where: { id },
      data: { passwordHash: newPasswordHash },
    });

    return res.status(200).json({
      success: true,
      message: 'Password pegawai berhasil direset',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 5. Hapus Akun Pegawai oleh Owner
 * DELETE /api/v1/users/:id
 * Akses: Khusus OWNER
 * Proteksi:
 * - Akun OWNER tidak boleh dihapus.
 * - Pegawai dengan riwayat transaksi kasir akan di-soft-delete (isActive: false) untuk menjaga FK dan audit.
 * - Pegawai tanpa riwayat transaksi kasir akan di-hard-delete.
 */
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    const target = await prisma.user.findUnique({
      where: { id },
    });

    if (!target) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Pegawai tidak ditemukan' },
      });
    }

    if (target.role === 'OWNER') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Akun Owner tidak boleh dihapus demi menjaga integritas sistem',
        },
      });
    }

    // Cek apakah pegawai memiliki riwayat transaksi kasir
    const txCount = await prisma.transaction.count({
      where: { cashierId: id },
    });

    if (txCount > 0) {
      // Soft delete jika pernah memproses transaksi
      await prisma.user.update({
        where: { id },
        data: { isActive: false },
      });

      return res.status(200).json({
        success: true,
        message: 'Akun pegawai berhasil dinonaktifkan (soft delete) untuk menjaga integritas riwayat transaksi kasir',
      });
    } else {
      // Hard delete jika belum pernah memproses transaksi
      await prisma.user.delete({
        where: { id },
      });

      return res.status(200).json({
        success: true,
        message: 'Akun pegawai berhasil dihapus',
      });
    }
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  resetPassword,
  deleteUser,
};
