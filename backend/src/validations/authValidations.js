const Joi = require('joi');

const loginSchema = Joi.object({
  username: Joi.string().required().messages({
    'string.empty': 'Username tidak boleh kosong',
  }),
  password: Joi.string().required().messages({
    'string.empty': 'Password tidak boleh kosong',
  }),
});

/**
 * Validasi ubah kata sandi mandiri pengguna (Owner / Staff)
 * POST /api/v1/auth/change-password
 */
const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    'string.empty': 'Kata sandi saat ini tidak boleh kosong',
    'any.required': 'Kata sandi saat ini wajib diisi',
  }),
  newPassword: Joi.string().min(6).required().messages({
    'string.empty': 'Kata sandi baru tidak boleh kosong',
    'string.min': 'Kata sandi baru minimal 6 karakter',
    'any.required': 'Kata sandi baru wajib diisi',
  }),
});

module.exports = { loginSchema, changePasswordSchema };