const { Resend } = require("resend");
const { getEnv } = require("../config/env");
const { checkAndConsumeQuota } = require("./quotaGuard");

let resendClient = null;
let cachedKey = null;

const getResendClient = () => {
  const { resendApiKey } = getEnv();
  if (!resendApiKey) return null;
  if (!resendClient || cachedKey !== resendApiKey) {
    resendClient = new Resend(resendApiKey);
    cachedKey = resendApiKey;
  }
  return resendClient;
};

const sendEmail = async ({ to, subject, html, text, attachments }) => {
  const { emailFrom, resendApiKey } = getEnv();
  const client = getResendClient();

  if (!client || !resendApiKey) {
    return {
      sent: false,
      configured: false,
      reason: "Email delivery is not configured (RESEND_API_KEY is missing).",
    };
  }

  try {
    await checkAndConsumeQuota("email");

    const payload = {
      from: emailFrom,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      ...(text ? { text } : {}),
      ...(attachments ? { attachments } : {}),
    };

    const result = await client.emails.send(payload);
    if (result.error) {
      return {
        sent: false,
        configured: true,
        reason: result.error.message || "Failed to send email via Resend.",
      };
    }

    return {
      sent: true,
      configured: true,
      id: result.data?.id || null,
    };
  } catch (err) {
    return {
      sent: false,
      configured: true,
      reason: err.message || "Unexpected email provider error.",
    };
  }
};

module.exports = {
  sendEmail,
};
