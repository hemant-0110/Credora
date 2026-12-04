const Payment = require("../models/Payment");
const Invoice = require("../models/Invoice");
const { AppError, asyncHandler } = require("../utils/errors");
const { toMinorUnits, fromMinorUnits } = require("../utils/money");
const { createNotification, recordAuditLog } = require("../utils/notifications");

const recalculateInvoicePaymentState = async (invoice, userId) => {
  const completedPayments = await Payment.find({
    user: userId,
    invoice: invoice._id,
    type: "payment",
    status: "completed",
  }).lean();

  const totalPaidMinor = completedPayments.reduce((sum, p) => sum + (p.amountMinor || 0), 0);
  const clampedPaidMinor = Math.min(invoice.totalMinor || 0, Math.max(0, totalPaidMinor));
  const balanceDueMinor = Math.max(0, (invoice.totalMinor || 0) - clampedPaidMinor);

  invoice.amountPaidMinor = clampedPaidMinor;
  invoice.amountPaid = fromMinorUnits(clampedPaidMinor, invoice.currency);
  invoice.balanceDueMinor = balanceDueMinor;
  invoice.balanceDue = fromMinorUnits(balanceDueMinor, invoice.currency);

  if (invoice.status !== "Cancelled") {
    if (balanceDueMinor === 0 && (invoice.totalMinor || 0) > 0) {
      invoice.status = "Paid";
      invoice.paidAt = invoice.paidAt || new Date();
    } else if (clampedPaidMinor > 0) {
      invoice.status = "Partially Paid";
      invoice.paidAt = null;
    } else {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      if (invoice.dueDate && new Date(invoice.dueDate) < startOfToday) {
        invoice.status = "Overdue";
      } else {
        invoice.status = invoice.sentAt ? "Sent" : "Draft";
      }
      invoice.paidAt = null;
    }
  }

  await invoice.save();
  return invoice;
};

// GET /api/payments
exports.getPayments = asyncHandler(async (req, res) => {
  const { invoiceId, customerId, paymentMethod, startDate, endDate, q = "", page = 1, limit = 50 } = req.query;

  const query = { user: req.user._id };
  if (invoiceId) query.invoice = invoiceId;
  if (customerId) query.customer = customerId;
  if (paymentMethod && paymentMethod !== "All") query.paymentMethod = paymentMethod;

  if (startDate || endDate) {
    query.paymentDate = {};
    if (startDate) query.paymentDate.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.paymentDate.$lte = end;
    }
  }

  if (q && String(q).trim()) {
    const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = [{ reference: regex }, { notes: regex }, { paymentMethod: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [payments, totalCount] = await Promise.all([
    Payment.find(query)
      .populate("invoice", "invoiceNumber billTo total balanceDue status currency")
      .populate("customer", "name email businessName")
      .sort({ paymentDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Payment.countDocuments(query),
  ]);

  const completedTotalMinor = payments
    .filter((p) => p.type === "payment" && p.status === "completed")
    .reduce((sum, p) => sum + (p.amountMinor || 0), 0);

  res.json({
    payments,
    summary: {
      totalCollected: fromMinorUnits(completedTotalMinor),
      count: totalCount,
    },
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: totalCount,
      pages: Math.ceil(totalCount / limitNum) || 1,
    },
  });
});

// POST /api/payments
exports.createPayment = asyncHandler(async (req, res) => {
  const { invoiceId, amount, paymentDate, paymentMethod, reference, notes } = req.body;

  const invoice = await Invoice.findOne({
    _id: invoiceId,
    user: req.user._id,
  });

  if (!invoice) {
    throw new AppError(404, "Invoice not found.", "INVOICE_NOT_FOUND");
  }

  if (invoice.status === "Cancelled") {
    throw new AppError(400, "Cannot record a payment for a cancelled invoice.", "INVOICE_CANCELLED");
  }

  const remainingMinor = invoice.balanceDueMinor ?? Math.max(0, (invoice.totalMinor || 0) - (invoice.amountPaidMinor || 0));
  if (remainingMinor <= 0 || invoice.status === "Paid") {
    throw new AppError(400, "This invoice is already fully paid.", "INVOICE_ALREADY_PAID");
  }

  const paymentMinor = toMinorUnits(amount, invoice.currency);
  if (paymentMinor <= 0) {
    throw new AppError(400, "Payment amount must be greater than zero.", "INVALID_PAYMENT_AMOUNT");
  }

  if (paymentMinor > remainingMinor) {
    throw new AppError(
      400,
      `Payment exceeds remaining balance of ${invoice.currency} ${fromMinorUnits(remainingMinor, invoice.currency).toFixed(2)}.`,
      "PAYMENT_EXCEEDS_BALANCE"
    );
  }

  const payment = await Payment.create({
    user: req.user._id,
    invoice: invoice._id,
    customer: invoice.customer || null,
    amount: fromMinorUnits(paymentMinor, invoice.currency),
    amountMinor: paymentMinor,
    currency: invoice.currency,
    paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
    paymentMethod: paymentMethod || "Bank Transfer",
    reference: reference || "",
    type: "payment",
    status: "completed",
    notes: notes || "",
  });

  const updatedInvoice = await recalculateInvoicePaymentState(invoice, req.user._id);

  await createNotification({
    userId: req.user._id,
    type: "payment_recorded",
    title: `Payment recorded for ${invoice.invoiceNumber}`,
    message: `${invoice.currency} ${payment.amount.toFixed(2)} received via ${payment.paymentMethod}. Status: ${updatedInvoice.status}.`,
    link: `/invoices/${invoice._id}`,
    metadata: { invoiceId: invoice._id, paymentId: payment._id },
    userPreferences: req.user.notificationPreferences,
  });

  await recordAuditLog({
    userId: req.user._id,
    action: "PAYMENT_RECORDED",
    entityType: "Payment",
    entityId: payment._id,
    details: {
      invoiceNumber: invoice.invoiceNumber,
      amount: payment.amount,
      paymentMethod: payment.paymentMethod,
      newStatus: updatedInvoice.status,
    },
  });

  res.status(201).json({
    payment,
    invoice: updatedInvoice,
  });
});

// GET /api/payments/:id
exports.getPaymentById = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({
    _id: req.params.id,
    user: req.user._id,
  })
    .populate("invoice", "invoiceNumber billTo total balanceDue status currency")
    .populate("customer", "name email businessName")
    .lean();

  if (!payment) {
    throw new AppError(404, "Payment record not found.", "PAYMENT_NOT_FOUND");
  }

  res.json(payment);
});

// POST /api/payments/:id/refund
exports.refundPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!payment) {
    throw new AppError(404, "Payment record not found.", "PAYMENT_NOT_FOUND");
  }

  if (payment.type !== "payment" || payment.status === "refunded") {
    throw new AppError(400, "This payment has already been refunded or cannot be refunded.", "ALREADY_REFUNDED");
  }

  const invoice = await Invoice.findOne({
    _id: payment.invoice,
    user: req.user._id,
  });

  if (!invoice) {
    throw new AppError(404, "Associated invoice not found.", "INVOICE_NOT_FOUND");
  }

  payment.status = "refunded";
  await payment.save();

  const refundRecord = await Payment.create({
    user: req.user._id,
    invoice: invoice._id,
    customer: payment.customer || null,
    amount: payment.amount,
    amountMinor: payment.amountMinor,
    currency: payment.currency,
    paymentDate: new Date(),
    paymentMethod: payment.paymentMethod,
    reference: req.body?.reference || `Refund of ${payment.reference || payment._id}`,
    type: "refund",
    status: "completed",
    refundedPayment: payment._id,
    notes: req.body?.notes || "Payment reversed/refunded",
  });

  const updatedInvoice = await recalculateInvoicePaymentState(invoice, req.user._id);

  await createNotification({
    userId: req.user._id,
    type: "payment_refunded",
    title: `Payment refunded for ${invoice.invoiceNumber}`,
    message: `${payment.currency} ${payment.amount.toFixed(2)} reversed. Balance due is now ${invoice.currency} ${updatedInvoice.balanceDue.toFixed(2)}.`,
    link: `/invoices/${invoice._id}`,
    metadata: { invoiceId: invoice._id, paymentId: refundRecord._id },
  });

  await recordAuditLog({
    userId: req.user._id,
    action: "PAYMENT_REFUNDED",
    entityType: "Payment",
    entityId: payment._id,
    details: { invoiceNumber: invoice.invoiceNumber, amount: payment.amount },
  });

  res.json({
    refundedPayment: payment,
    refundRecord,
    invoice: updatedInvoice,
  });
});
