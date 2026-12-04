const Invoice = require("../models/Invoice");
const Customer = require("../models/Customer");
const Payment = require("../models/Payment");
const BusinessProfile = require("../models/BusinessProfile");
const { getServiceStatus } = require("../config/env");
const { AppError, asyncHandler } = require("../utils/errors");
const { calculateInvoiceFinancials, fromMinorUnits } = require("../utils/money");
const { generateInvoicePdfBuffer } = require("../utils/pdf");
const { sendEmail } = require("../utils/mailer");
const { createNotification, recordAuditLog } = require("../utils/notifications");

const syncOverdueInvoicesForUser = async (user) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const candidates = await Invoice.find({
    user: user._id,
    status: { $in: ["Sent", "Viewed", "Partially Paid"] },
    dueDate: { $lt: startOfToday },
    balanceDueMinor: { $gt: 0 },
  });

  if (candidates.length === 0) return;

  for (const inv of candidates) {
    inv.status = "Overdue";
    await inv.save();
    await createNotification({
      userId: user._id,
      type: "invoice_overdue",
      title: `Invoice ${inv.invoiceNumber} is overdue`,
      message: `Payment of ${inv.currency} ${inv.balanceDue.toFixed(2)} from ${inv.billTo?.clientName || "client"} is past due.`,
      link: `/invoices/${inv._id}`,
      metadata: { invoiceId: inv._id },
      userPreferences: user.notificationPreferences,
    });
  }
};

const generateUniqueInvoiceNumber = async (userId) => {
  const profile = await BusinessProfile.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId } },
    { new: true, upsert: true }
  );

  const prefix = profile.invoicePrefix || "INV";
  let seq = profile.nextInvoiceNumber || 1;

  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = `${prefix}-${String(seq).padStart(3, "0")}`;
    const exists = await Invoice.exists({ user: userId, invoiceNumber: candidate });
    if (!exists) {
      profile.nextInvoiceNumber = seq + 1;
      await profile.save();
      return candidate;
    }
    seq += 1;
  }

  return `${prefix}-${Date.now().toString().slice(-6)}`;
};

// POST /api/invoices
exports.createInvoice = asyncHandler(async (req, res) => {
  const profile = await BusinessProfile.findOne({ user: req.user._id });
  const payload = req.body;

  let linkedCustomer = null;
  if (payload.customer) {
    linkedCustomer = await Customer.findOne({
      _id: payload.customer,
      user: req.user._id,
    });
    if (!linkedCustomer) {
      throw new AppError(404, "Selected customer was not found.", "CUSTOMER_NOT_FOUND");
    }
  }

  const invoiceNumber = payload.invoiceNumber
    ? payload.invoiceNumber.trim()
    : await generateUniqueInvoiceNumber(req.user._id);

  const duplicate = await Invoice.exists({
    user: req.user._id,
    invoiceNumber,
  });
  if (duplicate) {
    throw new AppError(
      409,
      `Invoice number ${invoiceNumber} already exists.`,
      "DUPLICATE_INVOICE_NUMBER"
    );
  }

  const currency = payload.currency || profile?.defaultCurrency || "USD";
  const financials = calculateInvoiceFinancials({
    items: payload.items,
    discountType: payload.discountType || "none",
    discountValue: payload.discountValue || 0,
    currency,
    amountPaidMinor: 0,
  });

  const billFrom = {
    businessName:
      payload.billFrom?.businessName ||
      profile?.businessName ||
      req.user.businessName ||
      req.user.name,
    email: payload.billFrom?.email || profile?.email || req.user.email,
    address: payload.billFrom?.address || profile?.address || req.user.address || "",
    phone: payload.billFrom?.phone || profile?.phone || req.user.phone || "",
    taxId: payload.billFrom?.taxId || profile?.taxId || "",
  };

  const billTo = {
    clientName: payload.billTo?.clientName || linkedCustomer?.name || "",
    email: payload.billTo?.email || linkedCustomer?.email || "",
    address: payload.billTo?.address || linkedCustomer?.billingAddress || "",
    phone: payload.billTo?.phone || linkedCustomer?.phone || "",
    businessName: payload.billTo?.businessName || linkedCustomer?.businessName || "",
    taxId: payload.billTo?.taxId || linkedCustomer?.taxId || "",
  };

  let status = payload.status || "Draft";
  let amountPaid = 0;
  let amountPaidMinor = 0;
  let balanceDue = financials.total;
  let balanceDueMinor = financials.totalMinor;
  let paidAt = null;

  if (status === "Paid") {
    amountPaidMinor = financials.totalMinor;
    amountPaid = financials.total;
    balanceDueMinor = 0;
    balanceDue = 0;
    paidAt = new Date();
  }

  const invoice = await Invoice.create({
    user: req.user._id,
    customer: linkedCustomer?._id || null,
    invoiceNumber,
    invoiceDate: payload.invoiceDate ? new Date(payload.invoiceDate) : new Date(),
    dueDate: payload.dueDate ? new Date(payload.dueDate) : null,
    currency,
    billFrom,
    billTo,
    items: financials.items,
    discountType: financials.discountType,
    discountValue: financials.discountValue,
    discountAmount: financials.discountAmount,
    discountMinor: financials.discountMinor,
    notes: payload.notes || "",
    paymentTerms: payload.paymentTerms || profile?.defaultPaymentTerms || "Net 15",
    status,
    subtotal: financials.subtotal,
    subtotalMinor: financials.subtotalMinor,
    taxTotal: financials.taxTotal,
    taxTotalMinor: financials.taxTotalMinor,
    total: financials.total,
    totalMinor: financials.totalMinor,
    amountPaid,
    amountPaidMinor,
    balanceDue,
    balanceDueMinor,
    paidAt,
    isAiGenerated: Boolean(payload.isAiGenerated),
  });

  if (status === "Paid" && financials.totalMinor > 0) {
    await Payment.create({
      user: req.user._id,
      invoice: invoice._id,
      customer: invoice.customer,
      amount: financials.total,
      amountMinor: financials.totalMinor,
      currency,
      paymentDate: new Date(),
      paymentMethod: "Other",
      reference: `Direct mark-paid (${invoice.invoiceNumber})`,
      type: "payment",
      status: "completed",
    });
  }

  await createNotification({
    userId: req.user._id,
    type: "invoice_created",
    title: `Invoice ${invoice.invoiceNumber} created`,
    message: `Created for ${invoice.billTo.clientName} (${currency} ${invoice.total.toFixed(2)}).`,
    link: `/invoices/${invoice._id}`,
    metadata: { invoiceId: invoice._id },
    userPreferences: req.user.notificationPreferences,
  });

  await recordAuditLog({
    userId: req.user._id,
    action: "INVOICE_CREATED",
    entityType: "Invoice",
    entityId: invoice._id,
    details: { invoiceNumber: invoice.invoiceNumber, total: invoice.total, currency },
  });

  res.status(201).json(invoice);
});

// GET /api/invoices
exports.getInvoices = asyncHandler(async (req, res) => {
  await syncOverdueInvoicesForUser(req.user);

  const {
    status,
    customerId,
    q = "",
    startDate,
    endDate,
    sortBy = "invoiceDate",
    sortOrder = "desc",
    page = 1,
    limit = 50,
  } = req.query;

  const query = { user: req.user._id };

  if (status && status !== "All") {
    query.status = status;
  }
  if (customerId) {
    query.customer = customerId;
  }
  if (startDate || endDate) {
    query.invoiceDate = {};
    if (startDate) query.invoiceDate.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.invoiceDate.$lte = end;
    }
  }
  if (q && String(q).trim()) {
    const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = [
      { invoiceNumber: regex },
      { "billTo.clientName": regex },
      { "billTo.email": regex },
      { "billTo.businessName": regex },
    ];
  }

  const allowedSortFields = new Set(["invoiceDate", "dueDate", "total", "invoiceNumber", "createdAt"]);
  const safeSortField = allowedSortFields.has(sortBy) ? sortBy : "invoiceDate";
  const safeOrder = sortOrder === "asc" ? 1 : -1;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [invoices, totalCount] = await Promise.all([
    Invoice.find(query)
      .populate("customer", "name email businessName")
      .sort({ [safeSortField]: safeOrder, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Invoice.countDocuments(query),
  ]);

  res.json({
    invoices,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: totalCount,
      pages: Math.ceil(totalCount / limitNum) || 1,
    },
  });
});

// GET /api/invoices/next-number
exports.getNextInvoiceNumber = asyncHandler(async (req, res) => {
  const profile = await BusinessProfile.findOne({ user: req.user._id });
  const prefix = profile?.invoicePrefix || "INV";
  let seq = profile?.nextInvoiceNumber || 1;

  for (let i = 0; i < 25; i++) {
    const candidate = `${prefix}-${String(seq).padStart(3, "0")}`;
    const exists = await Invoice.exists({ user: req.user._id, invoiceNumber: candidate });
    if (!exists) {
      return res.json({ invoiceNumber: candidate });
    }
    seq += 1;
  }

  res.json({ invoiceNumber: `${prefix}-${Date.now().toString().slice(-6)}` });
});

// GET /api/invoices/:id
exports.getInvoiceById = asyncHandler(async (req, res) => {
  await syncOverdueInvoicesForUser(req.user);

  const invoice = await Invoice.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).populate("customer", "name email businessName billingAddress phone taxId");

  if (!invoice) {
    throw new AppError(404, "Invoice not found.", "INVOICE_NOT_FOUND");
  }

  const payments = await Payment.find({
    user: req.user._id,
    invoice: invoice._id,
  })
    .sort({ paymentDate: -1 })
    .lean();

  res.json({
    ...invoice.toObject(),
    payments,
  });
});

// PUT /api/invoices/:id
exports.updateInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!invoice) {
    throw new AppError(404, "Invoice not found.", "INVOICE_NOT_FOUND");
  }

  const payload = req.body;

  if (payload.customer !== undefined) {
    if (payload.customer === null || payload.customer === "") {
      invoice.customer = null;
    } else {
      const cust = await Customer.findOne({
        _id: payload.customer,
        user: req.user._id,
      });
      if (!cust) {
        throw new AppError(404, "Selected customer was not found.", "CUSTOMER_NOT_FOUND");
      }
      invoice.customer = cust._id;
    }
  }

  if (payload.invoiceNumber && payload.invoiceNumber.trim() !== invoice.invoiceNumber) {
    const exists = await Invoice.exists({
      user: req.user._id,
      invoiceNumber: payload.invoiceNumber.trim(),
      _id: { $ne: invoice._id },
    });
    if (exists) {
      throw new AppError(409, "Invoice number already exists.", "DUPLICATE_INVOICE_NUMBER");
    }
    invoice.invoiceNumber = payload.invoiceNumber.trim();
  }

  if (payload.invoiceDate !== undefined) {
    invoice.invoiceDate = payload.invoiceDate ? new Date(payload.invoiceDate) : invoice.invoiceDate;
  }
  if (payload.dueDate !== undefined) {
    invoice.dueDate = payload.dueDate ? new Date(payload.dueDate) : null;
  }
  if (payload.currency !== undefined) invoice.currency = payload.currency;
  if (payload.billFrom !== undefined) {
    invoice.billFrom = { ...invoice.billFrom?.toObject?.(), ...payload.billFrom };
  }
  if (payload.billTo !== undefined) {
    invoice.billTo = { ...invoice.billTo?.toObject?.(), ...payload.billTo };
  }
  if (payload.notes !== undefined) invoice.notes = payload.notes;
  if (payload.paymentTerms !== undefined) invoice.paymentTerms = payload.paymentTerms;
  if (payload.discountType !== undefined) invoice.discountType = payload.discountType;
  if (payload.discountValue !== undefined) invoice.discountValue = payload.discountValue;

  const itemsForCalc = payload.items !== undefined ? payload.items : invoice.items;
  const financials = calculateInvoiceFinancials({
    items: itemsForCalc,
    discountType: invoice.discountType,
    discountValue: invoice.discountValue,
    currency: invoice.currency,
    amountPaidMinor: invoice.amountPaidMinor || 0,
  });

  invoice.items = financials.items;
  invoice.subtotal = financials.subtotal;
  invoice.subtotalMinor = financials.subtotalMinor;
  invoice.discountAmount = financials.discountAmount;
  invoice.discountMinor = financials.discountMinor;
  invoice.taxTotal = financials.taxTotal;
  invoice.taxTotalMinor = financials.taxTotalMinor;
  invoice.total = financials.total;
  invoice.totalMinor = financials.totalMinor;
  invoice.amountPaid = financials.amountPaid;
  invoice.amountPaidMinor = financials.amountPaidMinor;
  invoice.balanceDue = financials.balanceDue;
  invoice.balanceDueMinor = financials.balanceDueMinor;

  if (payload.status !== undefined) {
    if (payload.status === "Paid" && invoice.balanceDueMinor > 0) {
      // Record balancing manual payment for consistency
      const remainingMinor = invoice.balanceDueMinor;
      const remainingAmount = invoice.balanceDue;
      await Payment.create({
        user: req.user._id,
        invoice: invoice._id,
        customer: invoice.customer,
        amount: remainingAmount,
        amountMinor: remainingMinor,
        currency: invoice.currency,
        paymentDate: new Date(),
        paymentMethod: "Other",
        reference: `Marked paid (${invoice.invoiceNumber})`,
        type: "payment",
        status: "completed",
      });
      invoice.amountPaidMinor = invoice.totalMinor;
      invoice.amountPaid = invoice.total;
      invoice.balanceDueMinor = 0;
      invoice.balanceDue = 0;
      invoice.status = "Paid";
      invoice.paidAt = new Date();
    } else {
      invoice.status = payload.status;
      if (payload.status === "Sent" && !invoice.sentAt) invoice.sentAt = new Date();
      if (payload.status === "Viewed" && !invoice.viewedAt) invoice.viewedAt = new Date();
    }
  } else if (invoice.balanceDueMinor === 0 && invoice.totalMinor > 0 && invoice.status !== "Cancelled") {
    invoice.status = "Paid";
    invoice.paidAt = invoice.paidAt || new Date();
  }

  await invoice.save();

  await recordAuditLog({
    userId: req.user._id,
    action: "INVOICE_UPDATED",
    entityType: "Invoice",
    entityId: invoice._id,
    details: { invoiceNumber: invoice.invoiceNumber, status: invoice.status, total: invoice.total },
  });

  res.json(invoice);
});

// DELETE /api/invoices/:id
exports.deleteInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!invoice) {
    throw new AppError(404, "Invoice not found.", "INVOICE_NOT_FOUND");
  }

  const completedPayments = await Payment.countDocuments({
    user: req.user._id,
    invoice: invoice._id,
    status: "completed",
  });

  if (completedPayments > 0) {
    throw new AppError(
      409,
      "Cannot delete an invoice that has recorded payments. Cancel the invoice or refund payments first.",
      "INVOICE_HAS_PAYMENTS"
    );
  }

  await Payment.deleteMany({ user: req.user._id, invoice: invoice._id });
  await Invoice.deleteOne({ _id: invoice._id, user: req.user._id });

  await recordAuditLog({
    userId: req.user._id,
    action: "INVOICE_DELETED",
    entityType: "Invoice",
    entityId: invoice._id,
    details: { invoiceNumber: invoice.invoiceNumber },
  });

  res.json({ message: "Invoice deleted successfully." });
});

// POST /api/invoices/:id/duplicate
exports.duplicateInvoice = asyncHandler(async (req, res) => {
  const source = await Invoice.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).lean();

  if (!source) {
    throw new AppError(404, "Invoice not found.", "INVOICE_NOT_FOUND");
  }

  const newNumber = await generateUniqueInvoiceNumber(req.user._id);
  const financials = calculateInvoiceFinancials({
    items: source.items,
    discountType: source.discountType || "none",
    discountValue: source.discountValue || 0,
    currency: source.currency || "USD",
    amountPaidMinor: 0,
  });

  const duplicated = await Invoice.create({
    user: req.user._id,
    customer: source.customer || null,
    invoiceNumber: newNumber,
    invoiceDate: new Date(),
    dueDate: source.dueDate ? new Date(Date.now() + 15 * 24 * 60 * 60 * 1000) : null,
    currency: source.currency || "USD",
    billFrom: source.billFrom,
    billTo: source.billTo,
    items: financials.items,
    discountType: financials.discountType,
    discountValue: financials.discountValue,
    discountAmount: financials.discountAmount,
    discountMinor: financials.discountMinor,
    notes: source.notes || "",
    paymentTerms: source.paymentTerms || "Net 15",
    status: "Draft",
    subtotal: financials.subtotal,
    subtotalMinor: financials.subtotalMinor,
    taxTotal: financials.taxTotal,
    taxTotalMinor: financials.taxTotalMinor,
    total: financials.total,
    totalMinor: financials.totalMinor,
    amountPaid: 0,
    amountPaidMinor: 0,
    balanceDue: financials.total,
    balanceDueMinor: financials.totalMinor,
  });

  res.status(201).json(duplicated);
});

// POST /api/invoices/:id/send
exports.sendInvoiceEmail = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!invoice) {
    throw new AppError(404, "Invoice not found.", "INVOICE_NOT_FOUND");
  }

  const recipientEmail = (req.body?.to || invoice.billTo?.email || "").trim();
  if (!recipientEmail) {
    throw new AppError(400, "Customer email address is required to send this invoice.", "MISSING_RECIPIENT_EMAIL");
  }

  const status = getServiceStatus();
  if (!status.email.configured) {
    throw new AppError(
      503,
      "Cannot send invoice email because RESEND_API_KEY is not configured. You can download the PDF or mark the invoice as Sent manually.",
      "EMAIL_NOT_CONFIGURED"
    );
  }

  const profile = await BusinessProfile.findOne({ user: req.user._id });
  const pdfBuffer = await generateInvoicePdfBuffer(invoice, profile);

  const customSubject =
    req.body?.subject ||
    `Invoice ${invoice.invoiceNumber} from ${invoice.billFrom?.businessName || "Credora"}`;
  const customMessage =
    req.body?.message ||
    `Please find attached invoice ${invoice.invoiceNumber} for ${invoice.currency} ${invoice.total.toFixed(2)}.`;

  const emailRes = await sendEmail({
    to: recipientEmail,
    subject: customSubject,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111827;">
        <h2 style="color:#3157D5;margin-bottom:8px;">Invoice ${invoice.invoiceNumber}</h2>
        <p>Hello ${invoice.billTo?.clientName || "there"},</p>
        <p style="white-space:pre-line;">${customMessage}</p>
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:16px;margin:20px 0;">
          <p style="margin:4px 0;"><strong>Amount Due:</strong> ${invoice.currency} ${fromMinorUnits(invoice.balanceDueMinor, invoice.currency).toFixed(2)}</p>
          <p style="margin:4px 0;"><strong>Due Date:</strong> ${invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "Upon receipt"}</p>
        </div>
        <p style="font-size:12px;color:#64748B;">Sent via Credora</p>
      </div>
    `,
    text: customMessage,
    attachments: [
      {
        filename: `${invoice.invoiceNumber}.pdf`,
        content: pdfBuffer,
      },
    ],
  });

  if (!emailRes.sent) {
    throw new AppError(502, emailRes.reason || "Failed to send invoice email.", "EMAIL_SEND_FAILED");
  }

  if (invoice.status === "Draft") {
    invoice.status = "Sent";
  }
  invoice.sentAt = new Date();
  await invoice.save();

  await createNotification({
    userId: req.user._id,
    type: "invoice_sent",
    title: `Invoice ${invoice.invoiceNumber} sent`,
    message: `Emailed to ${recipientEmail}.`,
    link: `/invoices/${invoice._id}`,
    metadata: { invoiceId: invoice._id },
    userPreferences: req.user.notificationPreferences,
  });

  await recordAuditLog({
    userId: req.user._id,
    action: "INVOICE_SENT",
    entityType: "Invoice",
    entityId: invoice._id,
    details: { to: recipientEmail, emailId: emailRes.id },
  });

  res.json({
    message: `Invoice ${invoice.invoiceNumber} sent to ${recipientEmail}.`,
    invoice,
  });
});

// GET /api/invoices/:id/pdf
exports.downloadInvoicePdf = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).lean();

  if (!invoice) {
    throw new AppError(404, "Invoice not found.", "INVOICE_NOT_FOUND");
  }

  const profile = await BusinessProfile.findOne({ user: req.user._id }).lean();
  const pdfBuffer = await generateInvoicePdfBuffer(invoice, profile);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${invoice.invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf"`
  );
  res.send(pdfBuffer);
});

module.exports.syncOverdueInvoicesForUser = syncOverdueInvoicesForUser;
