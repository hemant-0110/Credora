const mongoose = require("mongoose");

const EXPENSE_CATEGORIES = [
  "Software",
  "Marketing",
  "Travel",
  "Office",
  "Salaries",
  "Equipment",
  "Utilities",
  "Other",
];

const EXPENSE_PAYMENT_METHODS = [
  "Bank Transfer",
  "Cash",
  "Card",
  "UPI",
  "Other",
];

const expenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    expenseDate: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    merchant: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      default: "Other",
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    amountMinor: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      default: "USD",
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    paymentMethod: {
      type: String,
      enum: EXPENSE_PAYMENT_METHODS,
      default: "Card",
    },
    receiptUrl: {
      type: String,
      default: "",
    },
    receiptOriginalName: {
      type: String,
      default: "",
    },
    notes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    aiSuggestedCategory: {
      type: String,
      default: "",
    },
    aiConfidence: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);

expenseSchema.index({ user: 1, expenseDate: -1 });
expenseSchema.index({ user: 1, category: 1 });

module.exports = mongoose.model("Expense", expenseSchema);
module.exports.EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;
module.exports.EXPENSE_PAYMENT_METHODS = EXPENSE_PAYMENT_METHODS;
