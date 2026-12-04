const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const path = require("path");
const mongoose = require("mongoose");

const { validateEnv, getServiceStatus } = require("./config/env");
const { connectDB } = require("./config/db");
const { apiLimiter } = require("./middlewares/rateLimiters");
const { errorHandler } = require("./utils/errors");

const authRoutes = require("./routes/authRoutes");
const customerRoutes = require("./routes/customerRoutes");
const invoiceRoutes = require("./routes/invoiceRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const reportRoutes = require("./routes/reportRoutes");
const aiRoutes = require("./routes/aiRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const searchRoutes = require("./routes/searchRoutes");
const { protect } = require("./middlewares/authMiddleware");
const { getMe, updateUserProfile } = require("./controllers/authController");

const { env, warnings } = validateEnv();

const app = express();

app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (env.corsOrigins.includes("*") || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// Local uploads static serving (when Cloudinary is not configured)
app.use(
  "/uploads",
  (req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    next();
  },
  express.static(path.join(__dirname, "uploads"))
);

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    product: "Credora",
    databaseState: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    services: getServiceStatus(),
  });
});

// Rate-limited API routes
app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/settings", settingsRoutes);
app.route("/api/profile").get(protect, getMe).put(protect, updateUserProfile);
app.use("/api/search", searchRoutes);

// 404 handler for unknown API endpoints
app.use("/api", (req, res) => {
  res.status(404).json({
    message: `API route not found: ${req.method} ${req.originalUrl}`,
    code: "ROUTE_NOT_FOUND",
  });
});

// Centralized error handler
app.use(errorHandler);

const startServer = async () => {
  try {
    warnings.forEach((w) => console.warn(`[Credora Config Warning] ${w}`));
    await connectDB();
    console.log("MongoDB connected");
    app.listen(env.port, () => {
      console.log(`Credora API server running on port ${env.port}`);
    });
  } catch (err) {
    console.error("Failed to start Credora API server:", err.message);
    process.exit(1);
  }
};

if (require.main === module && !env.isTest) {
  startServer();
}

module.exports = app;
module.exports.startServer = startServer;
