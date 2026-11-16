const Joi = require('joi');

/**
 * Validasi pembuatan transaksi baru (POS Checkout)
 */
const createTransactionSchema = Joi.object({
  invoiceNo: Joi.string().trim().max(30).optional().allow('', null),
  totalAmount: Joi.number().optional(),
  paymentMethod: Joi.string()
    .valid('CASH', 'TRANSFER', 'QRIS')
    .default('CASH')
    .messages({
      'any.only': 'Metode pembayaran harus salah satu dari CASH, TRANSFER, atau QRIS',
    }),
  amountPaid: Joi.number().min(0).default(0).messages({
    'number.base': 'Jumlah bayar harus berupa angka',
    'number.min': 'Jumlah bayar tidak boleh bernilai negatif',
  }),
  changeAmount: Joi.number().min(0).default(0).messages({
    'number.base': 'Jumlah kembalian harus berupa angka',
    'number.min': 'Jumlah kembalian tidak boleh bernilai negatif',
  }),
  note: Joi.string().trim().allow('', null).optional(),
  items: Joi.array()
    .min(1)
    .items(
      Joi.object({
        productId: Joi.string()
          .guid({ version: ['uuidv4'] })
          .required()
          .messages({
            'string.empty': 'Product ID tidak boleh kosong',
            'string.guid': 'Product ID harus berupa UUID yang valid',
            'any.required': 'Product ID wajib disertakan pada setiap item',
          }),
        quantity: Joi.number().integer().min(1).required().messages({
          'number.base': 'Jumlah item (quantity) harus berupa angka',
          'number.min': 'Jumlah item minimal 1',
          'any.required': 'Jumlah item wajib diisi',
        }),
      }).unknown(true)
    )
    .required()
    .messages({
      'array.base': 'Daftar item harus berupa array',
      'array.min': 'Transaksi minimal harus memiliki 1 item barang',
      'any.required': 'Daftar item belanja wajib disertakan',
    }),
}).unknown(true);

/**
 * Validasi pembatalan transaksi (Void)
 */
const voidTransactionSchema = Joi.object({
  reason: Joi.string().trim().max(255).allow('', null).optional(),
}).unknown(true);

module.exports = {
  createTransactionSchema,
  voidTransactionSchema,
};
