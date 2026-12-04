const Invoice = require("../models/Invoice");
const Customer = require("../models/Customer");
const Expense = require("../models/Expense");
const Payment = require("../models/Payment");
const { asyncHandler } = require("../utils/errors");

// GET /api/search?q=...
exports.globalSearch = asyncHandler(async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (!q) {
    return res.json({
      invoices: [],
      customers: [],
      expenses: [],
      payments: [],
    });
  }

  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

  const [invoices, customers, expenses, payments] = await Promise.all([
    Invoice.find({
      user: req.user._id,
      $or: [
        { invoiceNumber: regex },
        { "billTo.clientName": regex },
        { "billTo.email": regex },
      ],
    })
      .select("invoiceNumber billTo total currency status dueDate")
      .sort({ invoiceDate: -1 })
      .limit(5)
      .lean(),
    Customer.find({
      user: req.user._id,
      $or: [{ name: regex }, { email: regex }, { businessName: regex }],
    })
      .select("name email businessName isArchived")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Expense.find({
      user: req.user._id,
      $or: [{ merchant: regex }, { category: regex }, { description: regex }],
    })
      .select("merchant category amount currency expenseDate")
      .sort({ expenseDate: -1 })
      .limit(5)
      .lean(),
    Payment.find({
      user: req.user._id,
      $or: [{ reference: regex }, { paymentMethod: regex }, { notes: regex }],
    })
      .populate("invoice", "invoiceNumber")
      .select("amount currency paymentMethod reference paymentDate invoice")
      .sort({ paymentDate: -1 })
      .limit(5)
      .lean(),
  ]);

  res.json({
    invoices,
    customers,
    expenses,
    payments,
  });
});
