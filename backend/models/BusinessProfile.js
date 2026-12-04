const mongoose = require("mongoose");

const businessProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    businessName: { type: String, default: "", trim: true },
    logoUrl: { type: String, default: "" },
    email: { type: String, default: "", trim: true, lowercase: true },
    phone: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    website: { type: String, default: "", trim: true },
    taxId: { type: String, default: "", trim: true },
    defaultCurrency: { type: String, default: "USD", uppercase: true, trim: true },
    defaultTaxRate: { type: Number, default: 0, min: 0, max: 100 },
    invoicePrefix: { type: String, default: "INV", trim: true, maxlength: 12 },
    nextInvoiceNumber: { type: Number, default: 1, min: 1 },
    defaultPaymentTerms: { type: String, default: "Net 15", trim: true },
    invoiceFooter: {
      type: String,
      default: "Thank you for your business.",
      trim: true,
      maxlength: 500,
    },
    brandColor: { type: String, default: "#3157D5", trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("BusinessProfile", businessProfileSchema);
