const Joi = require('joi');

/**
 * Validasi pembuatan pegawai baru oleh Owner
 * POST /api/v1/users
 */
const createUserSchema = Joi.object({
  name: Joi.string().trim().max(100).required().messages({
    'string.empty': 'Nama pegawai tidak boleh kosong',
    'any.required': 'Nama pegawai wajib diisi',
  }),
  username: Joi.string()
    .trim()
    .alphanum()
    .min(3)
    .max(50)
    .required()
    .messages({
      'string.empty': 'Username tidak boleh kosong',
      'string.alphanum': 'Username hanya boleh berisi huruf dan angka',
      'string.min': 'Username minimal 3 karakter',
      'string.max': 'Username maksimal 50 karakter',
      'any.required': 'Username wajib diisi',
    }),
  password: Joi.string().min(6).required().messages({
    'string.empty': 'Password tidak boleh kosong',
    'string.min': 'Password minimal 6 karakter',
    'any.required': 'Password wajib diisi',
  }),
  role: Joi.string().valid('OWNER', 'STAFF').default('STAFF').optional().messages({
    'any.only': 'Role harus salah satu dari OWNER atau STAFF',
  }),
});

/**
 * Validasi pembaruan data / status pegawai oleh Owner
 * PATCH /api/v1/users/:id
 */
const updateUserSchema = Joi.object({
  name: Joi.string().trim().max(100).optional(),
  role: Joi.string().valid('OWNER', 'STAFF').optional().messages({
    'any.only': 'Role harus salah satu dari OWNER atau STAFF',
  }),
  isActive: Joi.boolean().optional(),
})
  .min(1)
  .messages({
    'object.min': 'Harus menyertakan setidaknya satu data yang ingin diperbarui (name, role, atau isActive)',
  });

/**
 * Validasi reset password pegawai oleh Owner
 * POST /api/v1/users/:id/reset-password
 */
const resetPasswordSchema = Joi.object({
  newPassword: Joi.string().min(6).required().messages({
    'string.empty': 'Password baru tidak boleh kosong',
    'string.min': 'Password baru minimal 6 karakter',
    'any.required': 'Password baru (newPassword) wajib diisi',
  }),
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  resetPasswordSchema,
};
