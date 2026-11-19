const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');

const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    const trimmedUsername = String(username || '').trim();

    // Mencari pengguna di database
    const user = await prisma.user.findFirst({
      where: {
        username: { equals: trimmedUsername, mode: 'insensitive' },
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: { message: 'Username atau password salah' },
      });
    }

    // Periksa status keaktifan akun kasir/pegawai
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'ACCOUNT_DEACTIVATED',
          message: 'Akun Anda telah dinonaktifkan oleh pemilik toko (Owner). Silakan hubungi Owner untuk mengaktifkan kembali akses Anda.',
        },
      });
    }

    // Cek kecocokan password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: { message: 'Username atau password salah' },
      });
    }

    // generate token
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET || 'secret_key_default',
      { expiresIn: '1d' }
    );

    // respons
    res.status(200).json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          username: user.username,
          role: user.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, name: true, username: true, role: true, createdAt: true },
    });

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Ubah Kata Sandi Mandiri (Owner / Staff)
 * POST /api/v1/auth/change-password
 * Akses: Pengguna yang sedang login (Authenticated)
 */
const changePassword = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Pengguna tidak ditemukan' },
      });
    }

    // Verifikasi kata sandi lama
    const isPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_PASSWORD',
          message: 'Kata sandi saat ini salah',
        },
      });
    }

    // Hash kata sandi baru
    const saltRounds = 10;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });

    return res.status(200).json({
      success: true,
      message: 'Kata sandi berhasil diperbarui',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { login, getMe, changePassword };