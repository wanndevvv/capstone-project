// src/config/db.js
const path = require("path");

// Pastikan environment variable DATABASE_URL selalu terisi baik saat dijalankan
// dari folder root proyek maupun dari dalam direktori backend
if (!process.env.DATABASE_URL) {
  require("dotenv").config({ path: path.join(__dirname, "../../.env") });
  if (!process.env.DATABASE_URL) {
    require("dotenv").config({ path: path.join(__dirname, "../../../.env") });
  }
}

const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient({
  log:
    process.env.NODE_ENV === "development"
      ? ["query", "error", "warn"] : ["error"],
});

module.exports = prisma;
