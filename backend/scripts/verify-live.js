const mongoose = require("mongoose");
const { getEnv, getServiceStatus } = require("../config/env");
const aiProvider = require("../utils/aiProvider");
const { Resend } = require("resend");
const { v2: cloudinary } = require("cloudinary");

const run = async () => {
  const env = getEnv();
  const status = getServiceStatus();

  console.log("=== Credora Live Integration Check ===");
  console.log("Port:", env.port);
  console.log("Client URL:", env.clientUrl);

  // 1. MongoDB check
  if (!env.mongoUri) {
    console.log("[MongoDB] MISSING: Set MONGODB_URI in backend/.env");
  } else {
    try {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 8000 });
      console.log("[MongoDB] CONNECTED successfully.");
      await mongoose.disconnect();
    } catch (err) {
      console.log("[MongoDB] FAILED:", err.message);
    }
  }

  // 2. AI Provider check
  if (!status.ai.configured) {
    console.log("[AI] NOT CONFIGURED: Set GEMINI_API_KEY or GROQ_API_KEY in backend/.env");
  } else {
    try {
      const reply = await aiProvider.generateAiText({
        prompt: 'Reply with the single word "OK".',
        systemPrompt: "Respond concisely.",
      });
      console.log(`[AI (${status.ai.provider}/${status.ai.model})] CONNECTED:`, reply.trim().slice(0, 40));
    } catch (err) {
      console.log(`[AI (${status.ai.provider})] FAILED:`, err.message);
    }
  }

  // 3. Resend check
  if (!status.email.configured) {
    console.log("[Email / Resend] NOT CONFIGURED: Set RESEND_API_KEY in backend/.env");
  } else {
    try {
      const resend = new Resend(env.resendApiKey);
      const domains = await resend.domains.list();
      if (domains.error) {
        console.log("[Email / Resend] WARNING:", domains.error.message);
      } else {
        console.log(
          `[Email / Resend] CONNECTED (${domains.data?.data?.length ?? 0} domains listed).`
        );
      }
    } catch (err) {
      console.log("[Email / Resend] FAILED:", err.message);
    }
  }

  // 4. Cloudinary status
  if (!status.storage.configured) {
    console.log("[Storage] Using local backend/uploads/ fallback (Cloudinary env vars not set).");
  } else {
    try {
      cloudinary.config({
        cloud_name: env.cloudinaryCloudName,
        api_key: env.cloudinaryApiKey,
        api_secret: env.cloudinaryApiSecret,
      });
      const ping = await cloudinary.api.ping();
      console.log("[Storage / Cloudinary] CONNECTED:", ping.status || "ok");
    } catch (err) {
      console.log(
        "[Storage / Cloudinary] FAILED:",
        err?.message || err?.error?.message || JSON.stringify(err)
      );
    }
  }
};

run().catch((err) => {
  console.error("Verification script error:", err);
  process.exit(1);
});
