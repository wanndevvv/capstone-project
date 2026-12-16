const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const swaggerUI = require("swagger-ui-express");
const yaml = require("yamljs");

const errorHandler = require("./middlewares/ErrorHandling");
const authRoutes = require("./routes/authRoute");
const productRoutes = require("./routes/productRoute");
const categoryRoutes = require("./routes/categoryRoute");
const transactionRoutes = require("./routes/transactionRoute");
const userRoutes = require("./routes/userRoute");
const stockRoutes = require("./routes/stockRoute");
const publicRoutes = require("./routes/publicRoute");
const reportRoutes = require("./routes/reportRoute");
const aiRoutes = require("./routes/aiRoute");
const analyticsRoutes = require("./routes/analyticsRoute");

const app = express();

// load file openapi.yaml
const swaggerDocument = yaml.load(path.join(__dirname, "../docs/openapi.yaml"));

// Middlewares
app.use(cors());
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
        imgSrc: ["'self'", "data:", "https://validator.swagger.io"],
      },
    },
  })
);
app.use(express.json({ limit: "15mb" })); // Dukung base64 payload gambar produk terkompresi
app.use(express.urlencoded({ extended: true, limit: "15mb" }));

// Endpoint Dokumentasi API Interaktif (pakai CDN agar aset statis Swagger UI tampil di Vercel Serverless)
const SWAGGER_CDN = "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.17.14";
app.use(
  "/api-docs",
  swaggerUI.serve,
  swaggerUI.setup(swaggerDocument, {
    customCssUrl: `${SWAGGER_CDN}/swagger-ui.min.css`,
    customJs: [
      `${SWAGGER_CDN}/swagger-ui-bundle.min.js`,
      `${SWAGGER_CDN}/swagger-ui-standalone-preset.min.js`,
    ],
  })
);

// Server Routes
app.get("/", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Server berhasil berjalan!",
  });
});

// Main Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/transactions", transactionRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/stock", stockRoutes);
app.use("/api/v1/public", publicRoutes);
app.use("/api/v1/reports", reportRoutes);
app.use("/api/v1/analytics", analyticsRoutes);
app.use("/api/v1/ai", aiRoutes);
app.use("/ai", aiRoutes); // Dukung alias path langsung sesuai dokumen openapi

// Alias kompatibilitas integrasi pengaturan profil toko frontend
const { getStoreProfile, updateStoreProfile } = require("./controllers/publicController");
const { authenticate, authorize } = require("./middlewares/auth");
const validate = require("./middlewares/validation");
const { updateStoreProfileSchema } = require("./validations/publicValidations");

app.get("/api/v1/profile", getStoreProfile);
app.put("/api/v1/profile", authenticate, authorize("OWNER"), validate(updateStoreProfileSchema), updateStoreProfile);

// Error Handling Middleware
app.use(errorHandler);

const port = process.env.PORT || 3000;
if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Server aktif berjalan pada port http://localhost:${port}`);
  });
}

module.exports = app;
