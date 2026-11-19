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
const reportRoutes = require("./routes/reportRoute");
const aiRoutes = require("./routes/aiRoute");

const app = express();

// load file openapi.yaml
const swaggerDocument = yaml.load(path.join(__dirname, "../docs/openapi.yaml"));

// Middlewares
app.use(cors());
app.use(helmet());
app.use(express.json({ limit: "15mb" })); // Dukung base64 payload gambar produk terkompresi
app.use(express.urlencoded({ extended: true, limit: "15mb" }));

// Endpoint Dokumentasi API Interaktif
app.use("/api-docs", swaggerUI.serve, swaggerUI.setup(swaggerDocument));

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
app.use("/api/v1/reports", reportRoutes);
app.use("/api/v1/ai", aiRoutes);
app.use("/ai", aiRoutes); // Dukung alias path langsung sesuai dokumen openapi

// Error Handling Middleware
app.use(errorHandler);

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server aktif berjalan pada port http://localhost:${port}`);
});
