const { z } = require("zod");
const { INVOICE_STATUSES } = require("../models/Invoice");
const { EXPENSE_CATEGORIES, EXPENSE_PAYMENT_METHODS } = require("../models/Expense");
const { PAYMENT_METHODS } = require("../models/Payment");

const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(80),
  email: z.string().trim().email("Valid email address is required").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  termsAccepted: z.boolean().refine((v) => v === true, {
    message: "You must accept the Terms of Service and Privacy Policy.",
  }).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email address is required").toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, "Reset token is required"),
  password: z.string().min(6, "New password must be at least 6 characters").max(128),
});

const verifyEmailSchema = z.object({
  token: z.string().trim().min(10, "Verification token is required"),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters").max(128),
});

const customerSchema = z.object({
  name: z.string().trim().min(1, "Customer name is required").max(120),
  email: z.string().trim().email("Invalid email").or(z.literal("")).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  businessName: z.string().trim().max(120).optional().default(""),
  billingAddress: z.string().trim().max(500).optional().default(""),
  taxId: z.string().trim().max(60).optional().default(""),
  notes: z.string().trim().max(1000).optional().default(""),
  isArchived: z.boolean().optional(),
});

const invoiceItemSchema = z.object({
  name: z.string().trim().min(1, "Item name is required").max(200),
  description: z.string().trim().max(500).optional().default(""),
  quantity: z.coerce.number().positive("Quantity must be greater than 0"),
  unitPrice: z.coerce.number().min(0, "Unit price cannot be negative"),
  taxPercent: z.coerce.number().min(0).max(100).optional().default(0),
});

const invoiceCreateSchema = z.object({
  customer: z.string().trim().optional().nullable(),
  invoiceNumber: z.string().trim().min(1, "Invoice number is required").max(40).optional(),
  invoiceDate: z.string().or(z.date()).optional(),
  dueDate: z.string().or(z.date()).optional().nullable(),
  currency: z.string().trim().length(3).toUpperCase().optional().default("USD"),
  billFrom: z
    .object({
      businessName: z.string().trim().optional().default(""),
      email: z.string().trim().optional().default(""),
      address: z.string().trim().optional().default(""),
      phone: z.string().trim().optional().default(""),
      taxId: z.string().trim().optional().default(""),
    })
    .optional(),
  billTo: z.object({
    clientName: z.string().trim().min(1, "Customer / client name is required"),
    email: z.string().trim().optional().default(""),
    address: z.string().trim().optional().default(""),
    phone: z.string().trim().optional().default(""),
    businessName: z.string().trim().optional().default(""),
    taxId: z.string().trim().optional().default(""),
  }),
  items: z.array(invoiceItemSchema).min(1, "At least one line item is required"),
  discountType: z.enum(["none", "percentage", "fixed"]).optional().default("none"),
  discountValue: z.coerce.number().min(0).optional().default(0),
  notes: z.string().trim().max(2000).optional().default(""),
  paymentTerms: z.string().trim().max(60).optional().default("Net 15"),
  status: z.enum(INVOICE_STATUSES).optional().default("Draft"),
  isAiGenerated: z.boolean().optional().default(false),
});

const invoiceUpdateSchema = invoiceCreateSchema.partial();

const expenseSchema = z.object({
  expenseDate: z.string().or(z.date()).optional(),
  merchant: z.string().trim().min(1, "Merchant name is required").max(120),
  category: z.enum(EXPENSE_CATEGORIES).optional().default("Other"),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  currency: z.string().trim().length(3).toUpperCase().optional().default("USD"),
  description: z.string().trim().max(500).optional().default(""),
  paymentMethod: z.enum(EXPENSE_PAYMENT_METHODS).optional().default("Card"),
  notes: z.string().trim().max(1000).optional().default(""),
  aiSuggestedCategory: z.string().trim().optional().default(""),
  aiConfidence: z.coerce.number().min(0).max(1).nullable().optional(),
});

const paymentCreateSchema = z.object({
  invoiceId: z.string().trim().min(1, "Invoice ID is required"),
  amount: z.coerce.number().positive("Payment amount must be greater than 0"),
  paymentDate: z.string().or(z.date()).optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).optional().default("Bank Transfer"),
  reference: z.string().trim().max(120).optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
});

const settingsUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  theme: z.enum(["light", "dark"]).optional(),
  notificationPreferences: z
    .object({
      invoiceCreated: z.boolean().optional(),
      invoiceSent: z.boolean().optional(),
      paymentRecorded: z.boolean().optional(),
      invoiceOverdue: z.boolean().optional(),
      expenseAdded: z.boolean().optional(),
      aiExtraction: z.boolean().optional(),
      emailNotifications: z.boolean().optional(),
    })
    .optional(),
  businessProfile: z
    .object({
      businessName: z.string().trim().max(120).optional(),
      email: z.string().trim().email().or(z.literal("")).optional(),
      phone: z.string().trim().max(40).optional(),
      address: z.string().trim().max(500).optional(),
      website: z.string().trim().max(200).optional(),
      taxId: z.string().trim().max(60).optional(),
      defaultCurrency: z.string().trim().length(3).toUpperCase().optional(),
      defaultTaxRate: z.coerce.number().min(0).max(100).optional(),
      invoicePrefix: z.string().trim().min(1).max(12).optional(),
      nextInvoiceNumber: z.coerce.number().int().min(1).optional(),
      defaultPaymentTerms: z.string().trim().max(60).optional(),
      invoiceFooter: z.string().trim().max(500).optional(),
      brandColor: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    })
    .optional(),
});

// AI Output Validation Schemas
const aiGeneratedInvoiceSchema = z.object({
  clientName: z.string().trim().min(1).default("Client"),
  email: z.string().trim().optional().default(""),
  address: z.string().trim().optional().default(""),
  phone: z.string().trim().optional().default(""),
  currency: z.string().trim().length(3).toUpperCase().optional().default("USD"),
  paymentTerms: z.string().trim().optional().default("Net 15"),
  dueInDays: z.coerce.number().int().min(0).max(365).optional().default(15),
  notes: z.string().trim().optional().default(""),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        description: z.string().trim().optional().default(""),
        quantity: z.coerce.number().positive().default(1),
        unitPrice: z.coerce.number().min(0).default(0),
        taxPercent: z.coerce.number().min(0).max(100).optional().default(0),
      })
    )
    .min(1),
});

const aiExpenseCategoriseSchema = z.object({
  merchant: z.string().trim().default("Unknown Merchant"),
  category: z.enum(EXPENSE_CATEGORIES).default("Other"),
  confidence: z.coerce.number().min(0).max(1).default(0.5),
  uncertain: z.boolean().default(false),
  reason: z.string().trim().default(""),
  extractedAmount: z.coerce.number().min(0).nullable().optional().default(null),
  extractedDate: z.string().nullable().optional().default(null),
  currency: z.string().trim().max(3).optional().default("USD"),
});

const aiDocumentExtractionSchema = z.object({
  vendor: z.string().trim().default("Unknown Vendor"),
  date: z.string().nullable().optional().default(null),
  total: z.coerce.number().min(0).default(0),
  tax: z.coerce.number().min(0).optional().default(0),
  currency: z.string().trim().max(3).optional().default("USD"),
  suggestedCategory: z.enum(EXPENSE_CATEGORIES).optional().default("Other"),
  uncertainFields: z.array(z.string()).optional().default([]),
  lineItems: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        quantity: z.coerce.number().positive().default(1),
        unitPrice: z.coerce.number().min(0).default(0),
      })
    )
    .optional()
    .default([]),
});

const aiInsightsSchema = z.object({
  insights: z.array(
    z.object({
      title: z.string().trim().min(1),
      category: z.string().trim().default("Observation"),
      summary: z.string().trim().min(1),
      recommendation: z.string().trim().default(""),
    })
  ).min(1),
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  changePasswordSchema,
  customerSchema,
  invoiceCreateSchema,
  invoiceUpdateSchema,
  expenseSchema,
  paymentCreateSchema,
  settingsUpdateSchema,
  aiGeneratedInvoiceSchema,
  aiExpenseCategoriseSchema,
  aiDocumentExtractionSchema,
  aiInsightsSchema,
};
