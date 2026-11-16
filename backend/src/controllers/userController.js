const bcrypt = require('bcrypt');
const prisma = require('../config/db');

/**
 * Controller Manajemen Pengguna & Kasir Toko Frozen Food Azizah.
 * Mengelola pendaftaran kasir, perubahan status aktif/nonaktif,
 * reset kata sandi kasir, dan penghapusan akun kasir di database.
 */

/**
 * Mengambil daftar seluruh pengguna (Kasir & Owner).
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
      orderBy: { createdAt: 'asc' },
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
 * Mendaftarkan akun kasir baru.
 */
const createUser = async (req, res, next) => {
  try {
    const { name, username, password, role = 'STAFF' } = req.body;

    if (!name || !username || !password) {
      return res.status(400).json({
        success: false,
        error: { message: 'Nama, username, dan password wajib diisi' },
      });
    }

    const cleanUsername = username.trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { username: cleanUsername },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        error: { message: `Username "${cleanUsername}" sudah digunakan` },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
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
      message: 'Akun kasir berhasil didaftarkan ke database',
      data: newUser,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Memperbarui nama, status aktif/nonaktif, atau password kasir.
 */
const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, username, password, isActive, role } = req.body;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { message: 'Pengguna tidak ditemukan' },
      });
    }

    const updateData = {};
    if (name) updateData.name = name.trim();
    if (username) {
      const cleanUsername = username.trim().toLowerCase();
      if (cleanUsername !== user.username) {
        const duplicate = await prisma.user.findUnique({ where: { username: cleanUsername } });
        if (duplicate) {
          return res.status(400).json({
            success: false,
            error: { message: 'Username sudah digunakan oleh akun lain' },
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
          error: { message: 'Akun pemilik (Owner) tidak dapat dinonaktifkan' },
        });
      }
      updateData.isActive = Boolean(isActive);
    }
    if (role && ['OWNER', 'STAFF'].includes(role.toUpperCase())) {
      updateData.role = role.toUpperCase();
    }
    if (password && String(password).trim().length > 0) {
      updateData.passwordHash = await bcrypt.hash(password, 10);
    }

    const updated = await prisma.user.update({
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
      message: 'Data akun pegawai berhasil diperbarui',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Menghapus akun kasir dari database.
 */
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { message: 'Pengguna tidak ditemukan' },
      });
    }

    if (user.role === 'OWNER') {
      return res.status(403).json({
        success: false,
        error: { message: 'Akun pemilik (Owner) tidak dapat dihapus' },
      });
    }

    await prisma.user.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: `Akun kasir "${user.name}" berhasil dihapus dari database`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reset kata sandi kasir / pengguna oleh Owner.
 * Sesuai spesifikasi openapi.yaml: POST /api/v1/users/{id}/reset-password
 */
const resetPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || String(newPassword).trim().length < 4) {
      return res.status(400).json({
        success: false,
        error: { message: 'Password baru minimal 4 karakter' },
      });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { message: 'Pengguna tidak ditemukan' },
      });
    }

    const passwordHash = await bcrypt.hash(newPassword.trim(), 10);
    await prisma.user.update({
      where: { id },
      data: { passwordHash },
    });

    return res.status(200).json({
      success: true,
      message: 'Password pegawai berhasil direset',
    });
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
};

