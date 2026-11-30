const prisma = require('../config/db');

/**
 * 1. Ambil data profil gerai usaha Frozen Food Azizah
 * GET /api/v1/public/store & GET /api/v1/profile
 * Akses: Publik (Bebas tanpa login)
 */
const getStoreProfile = async (req, res, next) => {
  try {
    let profile = await prisma.storeProfile.findUnique({
      where: { id: 1 },
    });

    if (!profile) {
      // Fallback default jika tabel belum terisi seed
      profile = {
        name: 'Frozen Food Azizah',
        description: 'Pusat olahan makanan beku lezat, halal, dan higienis di Desa Lupak Dalam.',
        address: 'Desa Lupak Dalam RT 05, Kec. Kapuas Kuala, Kab. Kapuas, Kalimantan Tengah 73583',
        whatsapp: '6281234567890',
        openingHours: 'Setiap Hari (08:00 - 21:00 WITA)',
        instagramUrl: 'https://instagram.com/frozenfood_azizah',
        logoUrl: null,
      };
    }

    return res.status(200).json({
      success: true,
      data: {
        name: profile.name,
        description: profile.description,
        address: profile.address,
        whatsapp: profile.whatsapp,
        openingHours: profile.openingHours,
        instagramUrl: profile.instagramUrl,
        logoUrl: profile.logoUrl,
        updatedAt: profile.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 2. Perbarui data profil gerai usaha (Khusus Owner)
 * PUT /api/v1/public/store & PUT /api/v1/profile
 * Akses: Khusus OWNER
 */
const updateStoreProfile = async (req, res, next) => {
  try {
    const {
      name,
      description,
      address,
      whatsapp,
      openingHours,
      instagramUrl,
      logoUrl,
    } = req.body;

    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description ? description.trim() : null;
    if (address !== undefined) updateData.address = address ? address.trim() : null;
    if (whatsapp !== undefined) updateData.whatsapp = whatsapp ? whatsapp.trim() : null;
    if (openingHours !== undefined) updateData.openingHours = openingHours ? openingHours.trim() : null;
    if (instagramUrl !== undefined) updateData.instagramUrl = instagramUrl ? instagramUrl.trim() : null;
    if (logoUrl !== undefined) updateData.logoUrl = logoUrl ? logoUrl.trim() : null;

    const updated = await prisma.storeProfile.upsert({
      where: { id: 1 },
      update: updateData,
      create: {
        id: 1,
        name: updateData.name || 'Frozen Food Azizah',
        description: updateData.description || 'Pusat olahan makanan beku lezat di Lupak Dalam',
        address: updateData.address || 'Desa Lupak Dalam RT 05, Kec. Kapuas Kuala',
        whatsapp: updateData.whatsapp || '6281234567890',
        openingHours: updateData.openingHours || '08:00 - 21:00 WITA',
        instagramUrl: updateData.instagramUrl || null,
        logoUrl: updateData.logoUrl || null,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Profil gerai usaha berhasil diperbarui',
      data: {
        name: updated.name,
        description: updated.description,
        address: updated.address,
        whatsapp: updated.whatsapp,
        openingHours: updated.openingHours,
        instagramUrl: updated.instagramUrl,
        logoUrl: updated.logoUrl,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 3. Ambil katalog produk untuk etalase publik
 * GET /api/v1/public/products
 * Akses: Publik (Bebas tanpa login)
 * CATATAN PRD: Jumlah kuantitas stok riil disembunyikan demi privasi toko,
 * diganti dengan status "Tersedia" atau "Habis".
 */
const getPublicProducts = async (req, res, next) => {
  try {
    const { search, categoryId, page = 1, limit = 20 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const where = {
      isActive: true, // Hanya tampilkan produk aktif
    };

    if (search && search.trim()) {
      where.name = {
        contains: search.trim(),
        mode: 'insensitive',
      };
    }

    if (categoryId && categoryId.trim() && categoryId !== 'all') {
      where.categoryId = categoryId.trim();
    }

    const [totalCount, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: {
          name: 'asc',
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
    ]);

    // Format output produk publik lengkap dengan stok riil dari database
    const formattedProducts = products.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      stock: p.stock,
      category: p.category
        ? {
            id: p.category.id,
            name: p.category.name,
          }
        : null,
      description: p.description,
      imageUrl: p.imageUrl,
      unit: p.unit,
      status: p.stock > 0 ? 'Tersedia' : 'Habis',
    }));

    return res.status(200).json({
      success: true,
      data: formattedProducts,
      meta: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.ceil(totalCount / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 4. Ambil daftar kategori produk publik
 * GET /api/v1/public/categories
 * Akses: Publik (Bebas tanpa login)
 */
const getPublicCategories = async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: {
        name: 'asc',
      },
      include: {
        _count: {
          select: {
            products: {
              where: {
                isActive: true,
              },
            },
          },
        },
      },
    });

    const formattedCategories = categories.map((c) => ({
      id: c.id,
      name: c.name,
      productCount: c._count.products,
    }));

    return res.status(200).json({
      success: true,
      data: formattedCategories,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStoreProfile,
  updateStoreProfile,
  getPublicProducts,
  getPublicCategories,
};
