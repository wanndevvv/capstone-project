const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const prisma = require('../config/db');

async function check() {
  const cats = await prisma.category.findMany();
  console.log('Categories:', cats);
  const pCount = await prisma.product.count();
  console.log('Product count:', pCount);
}

check()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
