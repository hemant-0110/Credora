const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: "", trim: true },
  quantity: { type: Number, required: true, min: 0 },
  unitPrice: { type: Number, required: true, min: 0 },
  unitPriceMinor: { type: Number, default: 0 },
  taxPercent: { type: Number, default: 0, min: 0, max: 100 },
  total: { type: Number, required: true, min: 0 },
  totalMinor: { type: Number, default: 0 },
});

const INVOICE_STATUSES = [
  "Draft",
  "Sent",
  "Viewed",
  "Partially Paid",
  "Paid",
  "Overdue",
  "Cancelled",
];

const invoiceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
      index: true,
    },
    invoiceNumber: {
      type: String,
      required: true,
      trim: true,
    },
    invoiceDate: {
      type: Date,
      default: Date.now,
    },
    dueDate: {
      type: Date,
    },
    currency: {
      type: String,
      default: "USD",
      uppercase: true,
      trim: true,
    },
    billFrom: {
      businessName: { type: String, default: "" },
      email: { type: String, default: "" },
      address: { type: String, default: "" },
      phone: { type: String, default: "" },
      taxId: { type: String, default: "" },
    },
    billTo: {
      clientName: { type: String, required: true, trim: true },
      email: { type: String, default: "", trim: true },
      address: { type: String, default: "", trim: true },
      phone: { type: String, default: "", trim: true },
      businessName: { type: String, default: "", trim: true },
      taxId: { type: String, default: "", trim: true },
    },
    items: {
      type: [itemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one invoice line item is required.",
      },
    },
    discountType: {
      type: String,
      enum: ["none", "percentage", "fixed"],
      default: "none",
    },
    discountValue: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    discountMinor: { type: Number, default: 0 },
    notes: {
      type: String,
      default: "",
    },
    paymentTerms: {
      type: String,
      default: "Net 15",
    },
    status: {
      type: String,
      enum: INVOICE_STATUSES,
      default: "Draft",
      index: true,
    },
    subtotal: { type: Number, default: 0 },
    subtotalMinor: { type: Number, default: 0 },
    taxTotal: { type: Number, default: 0 },
    taxTotalMinor: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    totalMinor: { type: Number, default: 0 },
    amountPaid: { type: Number, default: 0 },
    amountPaidMinor: { type: Number, default: 0 },
    balanceDue: { type: Number, default: 0 },
    balanceDueMinor: { type: Number, default: 0 },
    sentAt: { type: Date, default: null },
    viewedAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    isAiGenerated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

invoiceSchema.index({ user: 1, invoiceNumber: 1 }, { unique: true });
invoiceSchema.index({ user: 1, invoiceDate: -1 });
invoiceSchema.index({ user: 1, status: 1, dueDate: 1 });

module.exports = mongoose.model("Invoice", invoiceSchema);
module.exports.INVOICE_STATUSES = INVOICE_STATUSES;
