const prisma = require('../config/db');

/**
 * Controller Kategori Produk Frozen Food Azizah.
 * Mengelola pembacaan, pembuatan, pembaruan, dan penghapusan kategori
 * di database PostgreSQL via Prisma.
 */

/**
 * Mengambil seluruh kategori produk beserta jumlah produk terkait.
 */
const getAllCategories = async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mengambil detail kategori berdasarkan ID.
 */
const getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: { select: { products: true } },
      },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        error: { message: 'Kategori tidak ditemukan' },
      });
    }

    return res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Menambahkan kategori produk baru.
 */
const createCategory = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Nama kategori wajib diisi',
        },
      });
    }

    const cleanName = name.trim();
    const existingCategory = await prisma.category.findFirst({
      where: {
        name: { equals: cleanName, mode: 'insensitive' },
      },
    });

    if (existingCategory) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'DUPLICATE_CATEGORY',
          message: 'Kategori dengan nama tersebut sudah ada',
        },
      });
    }

    const category = await prisma.category.create({
      data: {
        name: cleanName,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Kategori berhasil ditambahkan',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Memperbarui nama kategori produk.
 */
const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: { message: 'Nama kategori wajib diisi' },
      });
    }

    const existingCategory = await prisma.category.findUnique({
      where: { id },
    });

    if (!existingCategory) {
      return res.status(404).json({
        success: false,
        error: { message: 'Kategori tidak ditemukan' },
      });
    }

    const cleanName = name.trim();
    const duplicate = await prisma.category.findFirst({
      where: {
        id: { not: id },
        name: { equals: cleanName, mode: 'insensitive' },
      },
    });

    if (duplicate) {
      return res.status(400).json({
        success: false,
        error: { message: 'Kategori dengan nama tersebut sudah ada' },
      });
    }

    const updated = await prisma.category.update({
      where: { id },
      data: { name: cleanName },
    });

    return res.status(200).json({
      success: true,
      message: 'Kategori berhasil diperbarui',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Menghapus kategori produk.
 */
const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingCategory = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });

    if (!existingCategory) {
      return res.status(404).json({
        success: false,
        error: { message: 'Kategori tidak ditemukan' },
      });
    }

    // Lepaskan referensi categoryId pada produk sebelum menghapus (onDelete: SetNull di Prisma)
    await prisma.product.updateMany({
      where: { categoryId: id },
      data: { categoryId: null },
    });

    await prisma.category.delete({
      where: { id },
    });

    return res.status(200).json({
      success: true,
      message: 'Kategori berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllCategories,
  getCategories: getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
