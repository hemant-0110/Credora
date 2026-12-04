const dotenv = require("dotenv");

if (process.env.NODE_ENV !== "test") {
  dotenv.config();
}

const parseOrigins = (raw) => {
  if (!raw) {
    return ["http://localhost:5173", "http://127.0.0.1:5173"];
  }
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
};

const getEnv = () => {
  const nodeEnv = process.env.NODE_ENV || "development";
  const isProd = nodeEnv === "production";
  const isTest = nodeEnv === "test";

  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || "";
  const jwtAccessSecret =
    process.env.JWT_ACCESS_SECRET ||
    process.env.JWT_SECRET ||
    (isProd ? "" : "credora-dev-access-secret-change-in-production");
  const jwtRefreshPepper =
    process.env.JWT_REFRESH_PEPPER ||
    (isProd ? "" : "credora-dev-refresh-pepper-change-in-production");

  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const corsOrigins = parseOrigins(process.env.CORS_ORIGINS || clientUrl);

  return {
    nodeEnv,
    isProd,
    isTest,
    port: Number(process.env.PORT) || 8000,
    mongoUri,
    jwtAccessSecret,
    jwtRefreshPepper,
    accessTokenTtl: process.env.JWT_ACCESS_TTL || "1h",
    refreshTokenTtlDays: Number(process.env.JWT_REFRESH_TTL_DAYS) || 7,
    clientUrl,
    corsOrigins,
    aiProvider: (process.env.AI_PROVIDER || "gemini").toLowerCase(),
    geminiApiKey: process.env.GEMINI_API_KEY || "",
    geminiModel:
      process.env.GEMINI_MODEL ||
      process.env.GENAI_MODEL ||
      "gemini-2.5-flash",
    groqApiKey: process.env.GROQ_API_KEY || "",
    groqModel: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
    groqVisionModel: process.env.GROQ_VISION_MODEL || "qwen/qwen3.8-27b",
    aiDailyLimit: Math.max(1, Number(process.env.AI_DAILY_LIMIT) || 200),
    aiRpmLimit: Math.max(1, Number(process.env.AI_RPM_LIMIT) || 12),
    resendApiKey: process.env.RESEND_API_KEY || "",
    emailFrom: process.env.EMAIL_FROM || "Credora <onboarding@resend.dev>",
    emailDailyLimit: Math.max(1, Number(process.env.EMAIL_DAILY_LIMIT) || 80),
    emailHourlyLimit: Math.max(1, Number(process.env.EMAIL_HOURLY_LIMIT) || 25),
    cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || "",
    cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || "",
  };
};

const validateEnv = () => {
  const env = getEnv();
  const warnings = [];

  if (env.isProd) {
    if (!env.mongoUri) {
      throw new Error("MONGODB_URI is required in production.");
    }
    if (!process.env.JWT_ACCESS_SECRET && !process.env.JWT_SECRET) {
      throw new Error("JWT_ACCESS_SECRET is required in production.");
    }
    if (!process.env.JWT_REFRESH_PEPPER) {
      throw new Error("JWT_REFRESH_PEPPER is required in production.");
    }
  } else {
    if (!env.mongoUri && !env.isTest) {
      warnings.push("MONGODB_URI is not set; database connection will fail unless configured.");
    }
    if (!process.env.JWT_ACCESS_SECRET && !process.env.JWT_SECRET) {
      warnings.push("Using development fallback JWT_ACCESS_SECRET. Set JWT_ACCESS_SECRET in backend/.env.");
    }
  }

  return { env, warnings };
};

const getServiceStatus = () => {
  const env = getEnv();
  const aiConfigured =
    env.aiProvider === "groq"
      ? Boolean(env.groqApiKey)
      : Boolean(env.geminiApiKey || env.groqApiKey);

  return {
    database: Boolean(env.mongoUri),
    ai: {
      configured: aiConfigured,
      provider: env.aiProvider === "groq" && env.groqApiKey ? "groq" : env.geminiApiKey ? "gemini" : env.groqApiKey ? "groq" : "none",
      geminiConfigured: Boolean(env.geminiApiKey),
      groqConfigured: Boolean(env.groqApiKey),
      model: env.aiProvider === "groq" && env.groqApiKey ? env.groqModel : env.geminiModel,
    },
    email: {
      configured: Boolean(env.resendApiKey),
      provider: env.resendApiKey ? "resend" : "none",
    },
    storage: {
      configured: Boolean(
        env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
      ),
      provider:
        env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
          ? "cloudinary"
          : "local",
    },
  };
};

module.exports = {
  getEnv,
  validateEnv,
  getServiceStatus,
};
