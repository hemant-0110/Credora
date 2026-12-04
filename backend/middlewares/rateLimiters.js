const rateLimit = require("express-rate-limit");
const { getEnv } = require("../config/env");

const isTestEnv = process.env.NODE_ENV === "test";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTestEnv ? 500 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many authentication attempts. Please try again in 15 minutes.",
    code: "RATE_LIMIT_EXCEEDED",
  },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: () => (isTestEnv ? 500 : getEnv().aiRpmLimit),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Per-minute AI safety limit reached to protect your free-tier quota. Please wait a minute.",
    code: "AI_RATE_LIMIT_EXCEEDED",
  },
});

const emailLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: () => (isTestEnv ? 500 : getEnv().emailHourlyLimit),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Hourly email limit reached to protect your free-tier quota.",
    code: "EMAIL_RATE_LIMIT_EXCEEDED",
  },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTestEnv ? 2000 : 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many requests. Please slow down.",
    code: "RATE_LIMIT_EXCEEDED",
  },
});

module.exports = {
  authLimiter,
  aiLimiter,
  emailLimiter,
  apiLimiter,
};
