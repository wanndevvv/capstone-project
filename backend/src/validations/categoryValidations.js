const Joi = require('joi');

// validasi buat kategori baru
const createCategorySchema = Joi.object({
  name: Joi.string().max(80).required().messages({
    'string.empty': 'Nama kategori tidak boleh kosong',
    'any.required': 'Nama kategori wajib diisi',
  }),
});

module.exports = {
  createCategorySchema,
};
