const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    termsAcceptedAt: {
      type: Date,
      default: Date.now,
    },
    theme: {
      type: String,
      enum: ["light", "dark"],
      default: "light",
    },
    notificationPreferences: {
      invoiceCreated: { type: Boolean, default: true },
      invoiceSent: { type: Boolean, default: true },
      paymentRecorded: { type: Boolean, default: true },
      invoiceOverdue: { type: Boolean, default: true },
      expenseAdded: { type: Boolean, default: true },
      aiExtraction: { type: Boolean, default: true },
      emailNotifications: { type: Boolean, default: true },
    },
    businessName: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    phone: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
