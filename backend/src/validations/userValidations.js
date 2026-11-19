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
    .pattern(/^[a-zA-Z0-9._]+$/)
    .min(3)
    .max(50)
    .required()
    .messages({
      'string.empty': 'Username tidak boleh kosong',
      'string.pattern.base': 'Username hanya boleh berisi huruf, angka, titik (.), atau garis bawah (_)',
      'string.min': 'Username minimal 3 karakter',
      'string.max': 'Username maksimal 50 karakter',
      'any.required': 'Username wajib diisi',
    }),
  password: Joi.string().min(4).required().messages({
    'string.empty': 'Password tidak boleh kosong',
    'string.min': 'Password minimal 4 karakter',
    'any.required': 'Password wajib diisi',
  }),
  role: Joi.string().valid('OWNER', 'STAFF').default('STAFF').optional().messages({
    'any.only': 'Role harus salah satu dari OWNER atau STAFF',
  }),
}).unknown(true);

/**
 * Validasi pembaruan data / status pegawai oleh Owner
 * PUT / PATCH /api/v1/users/:id
 */
const updateUserSchema = Joi.object({
  name: Joi.string().trim().max(100).optional(),
  username: Joi.string()
    .trim()
    .pattern(/^[a-zA-Z0-9._]+$/)
    .min(3)
    .max(50)
    .optional()
    .messages({
      'string.pattern.base': 'Username hanya boleh berisi huruf, angka, titik (.), atau garis bawah (_)',
      'string.min': 'Username minimal 3 karakter',
      'string.max': 'Username maksimal 50 karakter',
    }),
  password: Joi.string().min(6).optional().messages({
    'string.min': 'Password minimal 6 karakter',
  }),
  role: Joi.string().valid('OWNER', 'STAFF').optional().messages({
    'any.only': 'Role harus salah satu dari OWNER atau STAFF',
  }),
  isActive: Joi.boolean().optional(),
  password: Joi.string().min(4).optional(),
})
  .min(1)
  .messages({
    'object.min': 'Harus menyertakan setidaknya satu data yang ingin diperbarui (name, username, password, role, atau isActive)',
  });

/**
 * Validasi reset password pegawai oleh Owner
 * POST /api/v1/users/:id/reset-password
 */
const resetPasswordSchema = Joi.object({
  newPassword: Joi.string().min(4).required().messages({
    'string.empty': 'Password baru tidak boleh kosong',
    'string.min': 'Password baru minimal 4 karakter',
    'any.required': 'Password baru (newPassword) wajib diisi',
  }),
}).unknown(true);

module.exports = {
  createUserSchema,
  updateUserSchema,
  resetPasswordSchema,
};
