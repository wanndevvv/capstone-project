/**
 * Data tiruan (mock data) resmi untuk prototype frontend Frozen Food Azizah.
 * Disesuaikan dengan kebutuhan PRD (UMKM Frozen Food Azizah - Lupak Dalam, Kapuas Kuala, Kalteng).
 */

export const STORE_PROFILE = {
  name: 'Frozen Food Azizah',
  tagline: 'Solusi Praktis & Halal Sajian Keluarga',
  owner: 'Ibu Ratna Wati',
  phone: '0812-3456-7890',
  whatsappUrl: 'https://wa.me/6281234567890?text=Halo%20Frozen%20Food%20Azizah,%20saya%20ingin%20memesan%20produk',
  address: 'Jl. Keramat No.RT.05, Lupak Dalam, Kec. Kapuas Kuala, Kabupaten Kapuas, Kalimantan Tengah 73583',
  district: 'Lupak Dalam, Kec. Kapuas Kuala',
  city: 'Kabupaten Kapuas',
  province: 'Kalimantan Tengah',
  postalCode: '73583',
  operatingHours: 'Setiap Hari, 08:00 - 21:00 WIB',
  googleMapsUrl: 'https://maps.google.com/?q=Lupak+Dalam+Kapuas+Kuala+Kabupaten+Kapuas+Kalimantan+Tengah',
  googleMapsEmbedUrl: 'https://maps.google.com/maps?q=Lupak%20Dalam%2C%20Kec.%20Kapuas%20Kuala%2C%20Kabupaten%20Kapuas%2C%20Kalimantan%20Tengah%2073583&t=&z=15&ie=UTF8&iwloc=&output=embed',
  qrisInfo: 'BCA / Mandiri / ShopeePay / QRIS atas nama Ratna Wati',
  bankAccount: {
    bank: 'Bank Central Asia (BCA)',
    number: '8691-234-567',
    holder: 'RATNA WATI',
  },
};

export const CATEGORIES = [
  { id: 'all', name: 'Semua Kategori' },
  { id: 'nugget-sosis', name: 'Nugget & Sosis' },
  { id: 'dimsum-ayam', name: 'Dimsum & Olahan' },
  { id: 'bakso-seafood', name: 'Bakso & Seafood' },
  { id: 'kentang-camilan', name: 'Kentang & Camilan' },
];

export const MOCK_PRODUCTS = [];

export const MOCK_TRANSACTIONS = [
  {
    id: 'TRX-20261031-001',
    cashierName: 'Ahmad Pegawai',
    date: '2026-10-31T20:15:00+08:00',
    itemsCount: 3,
    totalAmount: 135000,
    paymentMethod: 'TUNAI',
    cashGiven: 150000,
    change: 15000,
    status: 'SUKSES',
    items: [
      { name: 'Kanzler Crispy Chicken Nugget', qty: 2, price: 48000, subtotal: 96000 },
      { name: 'Aviko Shoestring French Fries 1kg', qty: 1, price: 38000, subtotal: 38000 },
    ],
  },
  {
    id: 'TRX-20261031-002',
    cashierName: 'Ratna Wati (Owner)',
    date: '2026-10-31T18:40:00+08:00',
    itemsCount: 2,
    totalAmount: 87000,
    paymentMethod: 'QRIS',
    cashGiven: 87000,
    change: 0,
    status: 'SUKSES',
    items: [
      { name: 'Kanzler Beef Wiener Sausage', qty: 1, price: 52000, subtotal: 52000 },
      { name: 'Dimsum Ayam Udang Premium (Isi 10)', qty: 1, price: 35000, subtotal: 35000 },
    ],
  },
  {
    id: 'TRX-20261031-003',
    cashierName: 'Ahmad Pegawai',
    date: '2026-10-31T15:20:00+08:00',
    itemsCount: 1,
    totalAmount: 45000,
    paymentMethod: 'TUNAI',
    cashGiven: 50000,
    change: 5000,
    status: 'SUKSES',
    items: [
      { name: 'Bakso Sapi Urat Super Azizah (Isi 25)', qty: 1, price: 45000, subtotal: 45000 },
    ],
  },
];

export const MOCK_REVENUE_SUMMARY = {
  todayRevenue: 267000,
  todayTransactions: 3,
  weeklyRevenue: 4320000,
  monthlyRevenue: 18450000,
  lowStockCount: 2,
  outOfStockCount: 1,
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

