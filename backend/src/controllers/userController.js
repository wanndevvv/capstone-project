const bcrypt = require('bcrypt');
const prisma = require('../config/db');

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

    // Cek duplikasi username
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

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const newUser = await prisma.user.create({
      data: {
        name,
        username,
        passwordHash,
        role,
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
 * PATCH /api/v1/users/:id
 * Akses: Khusus OWNER
 */
const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, role, isActive } = req.body;

    // Pastikan user ada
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
    if (name !== undefined) updateData.name = name;
    if (role !== undefined) updateData.role = role;
    if (isActive !== undefined) updateData.isActive = isActive;

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        isActive: true,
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
 * 4. Reset Kata Sandi Pegawai oleh Owner
 * POST /api/v1/users/:id/reset-password
 * Akses: Khusus OWNER
 */
const resetPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    // Pastikan user ada
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Pengguna tidak ditemukan' },
      });
    }

    // Hash password baru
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

module.exports = {
  getAllUsers,
  createUser,
  updateUser,
  resetPassword,
};
