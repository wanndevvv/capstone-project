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
 * Mengganti kata sandi pengguna aktif (Owner / Kasir).
 * Memverifikasi kata sandi saat ini sebelum memperbarui dengan hash baru.
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: { message: 'Sesi tidak valid atau telah berakhir' },
      });
    }

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: { message: 'Kata sandi lama dan kata sandi baru wajib diisi' },
      });
    }

    if (String(newPassword).trim().length < 4) {
      return res.status(400).json({
        success: false,
        error: { message: 'Kata sandi baru minimal 4 karakter' },
      });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { message: 'Pengguna tidak ditemukan' },
      });
    }

    // Verifikasi kecocokan kata sandi lama
    const isCurrentValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentValid) {
      return res.status(400).json({
        success: false,
        error: { message: 'Kata sandi saat ini (lama) tidak sesuai' },
      });
    }

    // Enkripsi dan simpan kata sandi baru
    const newPasswordHash = await bcrypt.hash(newPassword.trim(), 10);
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