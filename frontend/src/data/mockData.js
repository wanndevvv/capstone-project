/**
 * Data tiruan (mock data) resmi untuk prototype frontend Frozen Food Azizah.
 * Disesuaikan dengan kebutuhan PRD (UMKM Frozen Food Azizah - Lupak Dalam, Kapuas Kuala, Kalteng).
 */

export const STORE_PROFILE = {
  name: 'Frozen Food Azizah',
  tagline: 'Solusi Praktis & Halal Sajian Keluarga',
  owner: 'Ibu Ratna Wati',
  phone: '+62 852-5179-1031',
  whatsappUrl: 'https://wa.me/6285251791031?text=Halo%20Frozen%20Food%20Azizah,%20saya%20ingin%20memesan%20produk',
  address: 'Jl. Keramat No.RT.05, Lupak Dalam, Kec. Kapuas Kuala, Kabupaten Kapuas, Kalimantan Tengah 73583',
  district: 'Lupak Dalam, Kec. Kapuas Kuala',
  city: 'Kabupaten Kapuas',
  province: 'Kalimantan Tengah',
  postalCode: '73583',
  operatingHours: 'Setiap Hari, 08:00 - 21:00 WIB',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Jl.+Keramat+RT.05,+Lupak+Dalam,+Kec.+Kapuas+Kuala,+Kabupaten+Kapuas,+Kalimantan+Tengah+73583',
  googleMapsEmbedUrl:
    'https://www.google.com/maps?q=Lupak+Dalam,+Kec.+Kapuas+Kuala,+Kabupaten+Kapuas,+Kalimantan+Tengah&hl=id&z=14&output=embed',
  qrisInfo: 'QRIS & Transfer Bank BRI atas nama Ratna Wati',
  bankAccount: {
    bank: 'Bank BRI',
    number: '',
    holder: 'RATNA WATI',
  },
};

export const CATEGORIES = [
  { id: 'all', name: 'Semua Kategori' },
  { id: 'indomina', name: 'Indomina' },
  { id: 'cidea', name: 'Cidea' },
  { id: 'shifudu', name: 'Shifudu' },
  { id: 'sunfish', name: 'Sunfish' },
  { id: 'daging-aneka', name: 'Daging & Aneka Olahan' },
  { id: 'sosis-burger', name: 'Sosis & Burger Olahan' },
];

export const MOCK_PRODUCTS = [];

export const MOCK_TRANSACTIONS = [];

export const MOCK_REVENUE_SUMMARY = {
  todayRevenue: 0,
  todayTransactions: 0,
  weeklyRevenue: 0,
  monthlyRevenue: 0,
  lowStockCount: 0,
  outOfStockCount: 0,
};

export const MOCK_ROLES = {
  OWNER: {
    role: 'owner',
    title: 'Pemilik Toko (Owner)',
    name: 'Ibu Ratna Wati',
    badge: 'Owner',
    permissions: ['pos', 'products', 'inventory', 'history', 'reports', 'settings', 'users'],
  },
  STAFF: {
    role: 'staff',
    title: 'Pegawai Toko (Kasir)',
    name: 'Ahmad Hidayat',
    badge: 'Kasir',
    permissions: ['pos', 'products_view', 'inventory_restock', 'history'],
  },
  PUBLIC: {
    role: 'public',
    title: 'Pelanggan (Publik)',
    name: 'Tamu / Pelanggan',
    badge: 'Publik',
    permissions: ['catalog', 'guide'],
  },
};

