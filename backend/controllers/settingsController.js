const User = require("../models/User");
const BusinessProfile = require("../models/BusinessProfile");
const Customer = require("../models/Customer");
const Invoice = require("../models/Invoice");
const Payment = require("../models/Payment");
const Expense = require("../models/Expense");
const { getServiceStatus } = require("../config/env");
const { AppError, asyncHandler } = require("../utils/errors");
const { storeUploadedFile } = require("../utils/storage");
const { deleteUserAccountData } = require("./authController");

// GET /api/settings
exports.getSettings = asyncHandler(async (req, res) => {
  const profile = await BusinessProfile.findOneAndUpdate(
    { user: req.user._id },
    {
      $setOnInsert: {
        user: req.user._id,
        businessName: req.user.businessName || "",
        email: req.user.email,
        phone: req.user.phone || "",
        address: req.user.address || "",
      },
    },
    { new: true, upsert: true }
  ).lean();

  res.json({
    user: {
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      isEmailVerified: req.user.isEmailVerified,
      theme: req.user.theme || "light",
      notificationPreferences: req.user.notificationPreferences || {},
    },
    businessProfile: profile,
    serviceStatus: getServiceStatus(),
  });
});

// PUT /api/settings
exports.updateSettings = asyncHandler(async (req, res) => {
  const { name, theme, notificationPreferences, businessProfile } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new AppError(404, "User not found.", "USER_NOT_FOUND");
  }

  if (name !== undefined) user.name = name;
  if (theme !== undefined) user.theme = theme;
  if (notificationPreferences !== undefined) {
    user.notificationPreferences = {
      ...user.notificationPreferences?.toObject?.(),
      ...notificationPreferences,
    };
  }
  if (businessProfile?.businessName !== undefined) {
    user.businessName = businessProfile.businessName;
  }
  if (businessProfile?.address !== undefined) {
    user.address = businessProfile.address;
  }
  if (businessProfile?.phone !== undefined) {
    user.phone = businessProfile.phone;
  }

  await user.save();

  const updatedProfile = await BusinessProfile.findOneAndUpdate(
    { user: user._id },
    {
      $set: businessProfile || {},
      $setOnInsert: { user: user._id },
    },
    { new: true, upsert: true }
  ).lean();

  res.json({
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
      theme: user.theme,
      notificationPreferences: user.notificationPreferences,
      businessName: updatedProfile.businessName,
      address: updatedProfile.address,
      phone: updatedProfile.phone,
      defaultCurrency: updatedProfile.defaultCurrency,
      logoUrl: updatedProfile.logoUrl,
    },
    businessProfile: updatedProfile,
  });
});

// POST /api/settings/logo
exports.uploadBusinessLogo = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError(400, "Please upload a logo image (PNG, JPEG, or WebP).", "MISSING_FILE");
  }
  if (req.file.mimetype === "application/pdf") {
    throw new AppError(400, "Logo must be an image file (PNG, JPEG, or WebP).", "INVALID_LOGO_TYPE");
  }

  const stored = await storeUploadedFile(req.file, req.user._id, "logos");
  const profile = await BusinessProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: { logoUrl: stored.url }, $setOnInsert: { user: req.user._id } },
    { new: true, upsert: true }
  ).lean();

  res.json({ logoUrl: stored.url, businessProfile: profile });
});

// GET /api/settings/export
exports.exportAccountData = asyncHandler(async (req, res) => {
  const [profile, customers, invoices, payments, expenses] = await Promise.all([
    BusinessProfile.findOne({ user: req.user._id }).lean(),
    Customer.find({ user: req.user._id }).lean(),
    Invoice.find({ user: req.user._id }).lean(),
    Payment.find({ user: req.user._id }).lean(),
    Expense.find({ user: req.user._id }).lean(),
  ]);

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    platform: "Credora",
    account: {
      name: req.user.name,
      email: req.user.email,
      isEmailVerified: req.user.isEmailVerified,
      createdAt: req.user.createdAt,
    },
    businessProfile: profile,
    customers,
    invoices,
    payments,
    expenses,
  };

  res.setHeader("Content-Type", "application/json");
  res.setHeader("Content-Disposition", 'attachment; filename="credora-data-export.json"');
  res.send(JSON.stringify(exportPayload, null, 2));
});

// DELETE /api/settings/account
exports.deleteAccount = asyncHandler(async (req, res) => {
  const { password } = req.body;
  if (!password) {
    throw new AppError(400, "Please confirm your password to delete your account.", "PASSWORD_REQUIRED");
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!user || !(await user.matchPassword(password))) {
    throw new AppError(401, "Password is incorrect.", "INVALID_PASSWORD");
  }

  await deleteUserAccountData(user._id);
  res.clearCookie("credora_refresh", { path: "/api/auth" });
  res.json({ message: "Account and all associated financial data permanently deleted." });
});
