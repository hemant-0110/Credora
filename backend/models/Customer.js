const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    businessName: {
      type: String,
      default: "",
      trim: true,
    },
    billingAddress: {
      type: String,
      default: "",
      trim: true,
    },
    taxId: {
      type: String,
      default: "",
      trim: true,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

customerSchema.index({ user: 1, name: 1 });
customerSchema.index({ user: 1, email: 1 });

module.exports = mongoose.model("Customer", customerSchema);
