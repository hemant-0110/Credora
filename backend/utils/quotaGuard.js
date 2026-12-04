const mongoose = require("mongoose");
const ApiUsage = require("../models/ApiUsage");
const { getEnv } = require("../config/env");
const { AppError } = require("./errors");

const memoryFallback = new Map();

const getUtcDateKey = () => new Date().toISOString().slice(0, 10);

const getDailyLimitForService = (service) => {
  const env = getEnv();
  if (service === "ai") return env.aiDailyLimit;
  if (service === "email") return env.emailDailyLimit;
  return 100;
};

const checkAndConsumeQuota = async (service, limitOverride = null) => {
  const dailyLimit =
    limitOverride !== null ? Number(limitOverride) : getDailyLimitForService(service);
  if (!dailyLimit || dailyLimit <= 0) return { used: 0, limit: 0, remaining: 0 };

  const dateKey = getUtcDateKey();

  if (mongoose.connection.readyState === 1) {
    // Ensure document exists first (safe atomic upsert)
    await ApiUsage.updateOne(
      { service, dateKey },
      { $setOnInsert: { service, dateKey, count: 0 } },
      { upsert: true }
    );

    // Atomically increment only if count < dailyLimit
    const updated = await ApiUsage.findOneAndUpdate(
      { service, dateKey, count: { $lt: dailyLimit } },
      { $inc: { count: 1 } },
      { new: true }
    );

    if (!updated) {
      throw new AppError(
        429,
        `Daily safety cap reached for ${service.toUpperCase()} (${dailyLimit}/day) to protect your free-tier limit. Resets at 00:00 UTC.`,
        "DAILY_QUOTA_PROTECTED"
      );
    }

    return {
      dateKey,
      used: updated.count,
      limit: dailyLimit,
      remaining: Math.max(0, dailyLimit - updated.count),
    };
  }

  // In-memory fallback if DB isn't connected
  const key = `${service}:${dateKey}`;
  const current = memoryFallback.get(key) || 0;
  if (current >= dailyLimit) {
    throw new AppError(
      429,
      `Daily safety cap reached for ${service.toUpperCase()} (${dailyLimit}/day) to protect your free-tier limit. Resets at 00:00 UTC.`,
      "DAILY_QUOTA_PROTECTED"
    );
  }
  const next = current + 1;
  memoryFallback.set(key, next);
  return {
    dateKey,
    used: next,
    limit: dailyLimit,
    remaining: Math.max(0, dailyLimit - next),
  };
};

const getQuotaSummary = async () => {
  const dateKey = getUtcDateKey();
  const aiLimit = getDailyLimitForService("ai");
  const emailLimit = getDailyLimitForService("email");

  let aiUsed = 0;
  let emailUsed = 0;

  if (mongoose.connection.readyState === 1) {
    const records = await ApiUsage.find({ dateKey }).lean();
    records.forEach((r) => {
      if (r.service === "ai") aiUsed = r.count || 0;
      if (r.service === "email") emailUsed = r.count || 0;
    });
  } else {
    aiUsed = memoryFallback.get(`ai:${dateKey}`) || 0;
    emailUsed = memoryFallback.get(`email:${dateKey}`) || 0;
  }

  return {
    dateKey,
    ai: { used: aiUsed, limit: aiLimit, remaining: Math.max(0, aiLimit - aiUsed) },
    email: { used: emailUsed, limit: emailLimit, remaining: Math.max(0, emailLimit - emailUsed) },
  };
};

module.exports = {
  checkAndConsumeQuota,
  getQuotaSummary,
  getUtcDateKey,
};
