/**
 * Script Seeder Database Awal Frozen Food Azizah.
 * Digunakan untuk mengisi akun pemilik (Owner), staf kasir, dan profil gerai
 * sehingga endpoint login dan sistem dapat langsung diuji secara riil.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Memulai proses seeding database...');

  // 1. Hash kata sandi awal
  const ownerPasswordHash = await bcrypt.hash('password123', 10);
  const staffPasswordHash = await bcrypt.hash('kasir123', 10);

  // 2. Buat atau perbarui Akun Owner (Ibu Ratna Wati)
  const owner = await prisma.user.upsert({
    where: { username: 'ratna.wati' },
    update: {
      passwordHash: ownerPasswordHash,
      isActive: true,
    },
    create: {
      name: 'Ibu Ratna Wati',
      username: 'ratna.wati',
      passwordHash: ownerPasswordHash,
      role: 'OWNER',
      isActive: true,
    },
  });
  console.log(`✅ User Owner siap: ${owner.username} (Password: password123)`);

  // 3. Buat atau perbarui Akun Kasir (Ahmad Hidayat)
  const staff = await prisma.user.upsert({
    where: { username: 'ahmad.hidayat' },
    update: {
      passwordHash: staffPasswordHash,
      isActive: true,
    },
    create: {
      name: 'Ahmad Hidayat',
      username: 'ahmad.hidayat',
      passwordHash: staffPasswordHash,
      role: 'STAFF',
      isActive: true,
    },
  });
  console.log(`✅ User Kasir siap: ${staff.username} (Password: kasir123)`);

  // 4. Profil Toko Resmi
  await prisma.storeProfile.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: 'Frozen Food Azizah',
      description: 'Pusat makanan beku higienis terpercaya di Kapuas Kuala',
      address: 'Jl. Keramat No.RT.05, Lupak Dalam, Kec. Kapuas Kuala, Kabupaten Kapuas, Kalimantan Tengah 73583',
      whatsapp: '081234567890',
      openingHours: '07:30 - 21:00 WITA',
    },
  });
  console.log('✅ Profil toko berhasil di-seed.');

  // 5. Kategori Produk Dasar
  const defaultCategories = [
    'Nugget & Sosis',
    'Dimsum & Olahan',
    'Bakso & Seafood',
    'Kentang & Camilan',
    'Daging & Ayam',
  ];

  for (const catName of defaultCategories) {
    await prisma.category.upsert({
      where: { name: catName },
      update: {},
      create: { name: catName },
    });
  }
  console.log('✅ Kategori produk dasar berhasil di-seed.');

  console.log('🎉 Seeding database selesai dengan sukses!');
}

main()
  .catch((e) => {
    console.error('❌ Terjadi kesalahan saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

