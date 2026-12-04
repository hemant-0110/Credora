const User = require("../models/User");
const BusinessProfile = require("../models/BusinessProfile");
const RefreshToken = require("../models/RefreshToken");
const PasswordResetToken = require("../models/PasswordResetToken");
const EmailVerificationToken = require("../models/EmailVerificationToken");
const Customer = require("../models/Customer");
const Invoice = require("../models/Invoice");
const Payment = require("../models/Payment");
const Expense = require("../models/Expense");
const Notification = require("../models/Notification");
const AuditLog = require("../models/AuditLog");
const { getEnv, getServiceStatus } = require("../config/env");
const { AppError, asyncHandler } = require("../utils/errors");
const {
  signAccessToken,
  generateOpaqueToken,
  hashOpaqueToken,
} = require("../utils/tokens");
const { sendEmail } = require("../utils/mailer");
const { createNotification, recordAuditLog } = require("../utils/notifications");

const REFRESH_COOKIE_NAME = "credora_refresh";

const setRefreshCookie = (res, rawToken, rememberMe = true) => {
  const { isProd, refreshTokenTtlDays } = getEnv();
  const maxAgeMs = rememberMe
    ? refreshTokenTtlDays * 24 * 60 * 60 * 1000
    : 24 * 60 * 60 * 1000;

  res.cookie(REFRESH_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: maxAgeMs,
    path: "/api/auth",
  });
};

const clearRefreshCookie = (res) => {
  const { isProd } = getEnv();
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/api/auth",
  });
};

const issueSessionTokens = async (user, req, res, rememberMe = true) => {
  const { refreshTokenTtlDays } = getEnv();
  const accessToken = signAccessToken(user._id);
  const rawRefreshToken = generateOpaqueToken(32);
  const ttlDays = rememberMe ? refreshTokenTtlDays : 1;

  await RefreshToken.create({
    user: user._id,
    tokenHash: hashOpaqueToken(rawRefreshToken),
    expiresAt: new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000),
    userAgent: req.headers["user-agent"] || "",
  });

  setRefreshCookie(res, rawRefreshToken, rememberMe);
  return { accessToken, rawRefreshToken };
};

const serializeUser = (user, businessProfile = null) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  isEmailVerified: Boolean(user.isEmailVerified),
  theme: user.theme || "light",
  notificationPreferences: user.notificationPreferences || {},
  businessName: businessProfile?.businessName ?? user.businessName ?? "",
  address: businessProfile?.address ?? user.address ?? "",
  phone: businessProfile?.phone ?? user.phone ?? "",
  defaultCurrency: businessProfile?.defaultCurrency || "USD",
  logoUrl: businessProfile?.logoUrl || "",
  createdAt: user.createdAt,
});

const sendVerificationEmailForUser = async (user) => {
  const { clientUrl } = getEnv();
  const rawToken = generateOpaqueToken(32);
  await EmailVerificationToken.deleteMany({ user: user._id, usedAt: null });
  await EmailVerificationToken.create({
    user: user._id,
    tokenHash: hashOpaqueToken(rawToken),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const verifyUrl = `${clientUrl}/verify-email?token=${rawToken}`;
  const emailResult = await sendEmail({
    to: user.email,
    subject: "Verify your Credora account email",
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827;">
        <h2 style="color:#3157D5;margin-bottom:12px;">Welcome to Credora</h2>
        <p>Hi ${user.name},</p>
        <p>Please verify your email address to secure your Credora workspace.</p>
        <p style="margin:24px 0;">
          <a href="${verifyUrl}" style="background:#3157D5;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">Verify Email</a>
        </p>
        <p style="font-size:13px;color:#64748B;">Or paste this link in your browser: ${verifyUrl}</p>
      </div>
    `,
    text: `Verify your Credora account email: ${verifyUrl}`,
  });

  return emailResult;
};

// POST /api/auth/register
exports.registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError(409, "An account with this email already exists.", "EMAIL_EXISTS");
  }

  const user = await User.create({
    name,
    email,
    password,
    termsAcceptedAt: new Date(),
  });

  const profile = await BusinessProfile.create({
    user: user._id,
    email: user.email,
  });

  const { accessToken } = await issueSessionTokens(user, req, res, true);
  const verificationResult = await sendVerificationEmailForUser(user);

  await createNotification({
    userId: user._id,
    type: "account",
    title: "Welcome to Credora",
    message: verificationResult.sent
      ? "Account created. Please check your inbox to verify your email address."
      : "Account created. Add your business details in Settings to customize invoices.",
    link: "/settings",
  });

  await recordAuditLog({
    userId: user._id,
    action: "USER_REGISTERED",
    entityType: "User",
    entityId: user._id,
  });

  res.status(201).json({
    ...serializeUser(user, profile),
    token: accessToken,
    emailVerificationSent: verificationResult.sent,
    emailConfigured: verificationResult.configured,
    ...(verificationResult.sent ? {} : { emailMessage: verificationResult.reason }),
  });
});

// POST /api/auth/login
exports.loginUser = asyncHandler(async (req, res) => {
  const { email, password, rememberMe = true } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.matchPassword(password))) {
    throw new AppError(401, "Invalid email or password.", "INVALID_CREDENTIALS");
  }

  const profile = await BusinessProfile.findOne({ user: user._id });
  const { accessToken } = await issueSessionTokens(user, req, res, rememberMe);

  res.json({
    ...serializeUser(user, profile),
    token: accessToken,
  });
});

// POST /api/auth/refresh
exports.refreshSession = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!rawToken) {
    throw new AppError(401, "Refresh session not found.", "NO_REFRESH_TOKEN");
  }

  const tokenHash = hashOpaqueToken(rawToken);
  const stored = await RefreshToken.findOne({
    tokenHash,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!stored) {
    clearRefreshCookie(res);
    throw new AppError(401, "Session expired or revoked. Please sign in again.", "REFRESH_INVALID");
  }

  const user = await User.findById(stored.user);
  if (!user) {
    clearRefreshCookie(res);
    throw new AppError(401, "Account not found.", "UNAUTHORIZED");
  }

  stored.revokedAt = new Date();
  await stored.save();

  const profile = await BusinessProfile.findOne({ user: user._id });
  const { accessToken } = await issueSessionTokens(user, req, res, true);

  res.json({
    ...serializeUser(user, profile),
    token: accessToken,
  });
});

// POST /api/auth/logout
exports.logoutUser = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (rawToken) {
    await RefreshToken.updateOne(
      { tokenHash: hashOpaqueToken(rawToken) },
      { $set: { revokedAt: new Date() } }
    );
  }
  clearRefreshCookie(res);
  res.json({ message: "Signed out successfully." });
});

// GET /api/auth/me
exports.getMe = asyncHandler(async (req, res) => {
  const profile = await BusinessProfile.findOne({ user: req.user._id });
  res.json({
    ...serializeUser(req.user, profile),
    serviceStatus: getServiceStatus(),
  });
});

// PUT /api/auth/me
exports.updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new AppError(404, "User not found", "USER_NOT_FOUND");
  }

  if (req.body.name !== undefined) user.name = String(req.body.name).trim();
  if (req.body.businessName !== undefined) user.businessName = String(req.body.businessName).trim();
  if (req.body.address !== undefined) user.address = String(req.body.address).trim();
  if (req.body.phone !== undefined) user.phone = String(req.body.phone).trim();
  if (req.body.theme && ["light", "dark"].includes(req.body.theme)) {
    user.theme = req.body.theme;
  }

  await user.save();

  const profile = await BusinessProfile.findOneAndUpdate(
    { user: user._id },
    {
      $set: {
        ...(req.body.businessName !== undefined ? { businessName: user.businessName } : {}),
        ...(req.body.address !== undefined ? { address: user.address } : {}),
        ...(req.body.phone !== undefined ? { phone: user.phone } : {}),
      },
      $setOnInsert: { user: user._id, email: user.email },
    },
    { new: true, upsert: true }
  );

  res.json(serializeUser(user, profile));
});

// POST /api/auth/forgot-password
exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const { clientUrl } = getEnv();
  const status = getServiceStatus();

  if (!status.email.configured) {
    throw new AppError(
      503,
      "Password reset emails cannot be sent because RESEND_API_KEY is not configured on the server.",
      "EMAIL_NOT_CONFIGURED"
    );
  }

  const user = await User.findOne({ email });
  if (user) {
    const rawToken = generateOpaqueToken(32);
    await PasswordResetToken.deleteMany({ user: user._id, usedAt: null });
    await PasswordResetToken.create({
      user: user._id,
      tokenHash: hashOpaqueToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;
    const result = await sendEmail({
      to: user.email,
      subject: "Reset your Credora password",
      html: `
        <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827;">
          <h2 style="color:#3157D5;">Reset your password</h2>
          <p>Hi ${user.name},</p>
          <p>We received a request to reset your Credora password. This link expires in 1 hour.</p>
          <p style="margin:24px 0;">
            <a href="${resetUrl}" style="background:#3157D5;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">Reset Password</a>
          </p>
          <p style="font-size:13px;color:#64748B;">If you didn't request this, you can safely ignore this email.</p>
        </div>
      `,
      text: `Reset your Credora password: ${resetUrl}`,
    });

    if (!result.sent) {
      throw new AppError(502, result.reason || "Failed to send reset email.", "EMAIL_SEND_FAILED");
    }
  }

  res.json({
    message: "If an account with that email exists, a password reset link has been sent.",
  });
});

// POST /api/auth/reset-password
exports.resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = hashOpaqueToken(token);

  const resetRecord = await PasswordResetToken.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!resetRecord) {
    throw new AppError(400, "Reset token is invalid or has expired.", "INVALID_RESET_TOKEN");
  }

  const user = await User.findById(resetRecord.user).select("+password");
  if (!user) {
    throw new AppError(404, "User account not found.", "USER_NOT_FOUND");
  }

  user.password = password;
  await user.save();

  resetRecord.usedAt = new Date();
  await resetRecord.save();

  await RefreshToken.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await recordAuditLog({
    userId: user._id,
    action: "PASSWORD_RESET",
    entityType: "User",
    entityId: user._id,
  });

  res.json({ message: "Password has been reset successfully. You can now log in." });
});

// POST /api/auth/verify-email
exports.verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  const tokenHash = hashOpaqueToken(token);

  const record = await EmailVerificationToken.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    throw new AppError(400, "Verification token is invalid or expired.", "INVALID_VERIFICATION_TOKEN");
  }

  const user = await User.findById(record.user);
  if (!user) {
    throw new AppError(404, "User account not found.", "USER_NOT_FOUND");
  }

  user.isEmailVerified = true;
  await user.save();

  record.usedAt = new Date();
  await record.save();

  res.json({ message: "Email verified successfully.", isEmailVerified: true });
});

// POST /api/auth/resend-verification
exports.resendVerification = asyncHandler(async (req, res) => {
  if (req.user.isEmailVerified) {
    return res.json({ message: "Email is already verified.", alreadyVerified: true });
  }

  const status = getServiceStatus();
  if (!status.email.configured) {
    throw new AppError(
      503,
      "Verification emails cannot be sent because RESEND_API_KEY is not configured.",
      "EMAIL_NOT_CONFIGURED"
    );
  }

  const result = await sendVerificationEmailForUser(req.user);
  if (!result.sent) {
    throw new AppError(502, result.reason || "Failed to send verification email.", "EMAIL_SEND_FAILED");
  }

  res.json({ message: "Verification email sent successfully." });
});

// POST /api/auth/change-password
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+password");

  if (!user || !(await user.matchPassword(currentPassword))) {
    throw new AppError(401, "Current password is incorrect.", "INVALID_PASSWORD");
  }

  user.password = newPassword;
  await user.save();

  await RefreshToken.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await recordAuditLog({
    userId: user._id,
    action: "PASSWORD_CHANGED",
    entityType: "User",
    entityId: user._id,
  });

  res.json({ message: "Password updated successfully." });
});

// Helper used by settings account deletion
exports.deleteUserAccountData = async (userId) => {
  await Promise.all([
    Invoice.deleteMany({ user: userId }),
    Customer.deleteMany({ user: userId }),
    Payment.deleteMany({ user: userId }),
    Expense.deleteMany({ user: userId }),
    Notification.deleteMany({ user: userId }),
    BusinessProfile.deleteMany({ user: userId }),
    RefreshToken.deleteMany({ user: userId }),
    PasswordResetToken.deleteMany({ user: userId }),
    EmailVerificationToken.deleteMany({ user: userId }),
    AuditLog.deleteMany({ user: userId }),
    User.deleteOne({ _id: userId }),
  ]);
};
