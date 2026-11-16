const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  resetPassword,
} = require('../controllers/userController');
const validate = require('../middlewares/validation');
const { authenticate, authorize } = require('../middlewares/auth');
const {
  createUserSchema,
  updateUserSchema,
  resetPasswordSchema,
} = require('../validations/userValidations');

/**
 * Seluruh endpoint manajemen pegawai diproteksi:
 * 1. Harus Login (Bearer JWT)
 * 2. Khusus Role OWNER
 */
router.use(authenticate, authorize('OWNER'));

/**
 * 1. Ambil daftar seluruh pengguna / pegawai
 */
router.get('/', getAllUsers);

/**
 * 2. Tambah pegawai baru
 */
router.post('/', validate(createUserSchema), createUser);

/**
 * 3. Ubah data atau status aktif pegawai
 */
router.patch('/:id', validate(updateUserSchema), updateUser);

/**
 * 4. Reset kata sandi pegawai
 */
router.post('/:id/reset-password', validate(resetPasswordSchema), resetPassword);

/**
 * 5. Hapus akun pegawai
 */
router.delete('/:id', deleteUser);

module.exports = router;
