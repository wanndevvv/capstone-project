const Joi = require('joi');

const loginSchema = Joi.object({
  username: Joi.string().required().messages({
    'string.empty': 'Username tidak boleh kosong',
  }),
  password: Joi.string().required().messages({
    'string.empty': 'Password tidak boleh kosong',
  }),
});

module.exports = { loginSchema };