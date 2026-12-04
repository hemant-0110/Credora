const Expense = require("../models/Expense");
const { AppError, asyncHandler } = require("../utils/errors");
const { toMinorUnits, fromMinorUnits } = require("../utils/money");
const { storeUploadedFile } = require("../utils/storage");
const { createNotification, recordAuditLog } = require("../utils/notifications");

// GET /api/expenses
exports.getExpenses = asyncHandler(async (req, res) => {
  const { category, q = "", startDate, endDate, page = 1, limit = 50 } = req.query;

  const query = { user: req.user._id };
  if (category && category !== "All") {
    query.category = category;
  }
  if (startDate || endDate) {
    query.expenseDate = {};
    if (startDate) query.expenseDate.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.expenseDate.$lte = end;
    }
  }
  if (q && String(q).trim()) {
    const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = [
      { merchant: regex },
      { description: regex },
      { notes: regex },
      { category: regex },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [expenses, totalCount, categoryAgg] = await Promise.all([
    Expense.find(query).sort({ expenseDate: -1, createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    Expense.countDocuments(query),
    Expense.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$category",
          totalMinor: { $sum: "$amountMinor" },
          count: { $sum: 1 },
        },
      },
      { $sort: { totalMinor: -1 } },
    ]),
  ]);

  const totalAmountMinor = categoryAgg.reduce((sum, item) => sum + item.totalMinor, 0);

  res.json({
    expenses,
    summary: {
      totalAmount: fromMinorUnits(totalAmountMinor),
      count: totalCount,
      byCategory: categoryAgg.map((c) => ({
        category: c._id,
        total: fromMinorUnits(c.totalMinor),
        count: c.count,
      })),
    },
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: totalCount,
      pages: Math.ceil(totalCount / limitNum) || 1,
    },
  });
});

// POST /api/expenses
exports.createExpense = asyncHandler(async (req, res) => {
  const payload = req.body;
  const currency = (payload.currency || "USD").toUpperCase();
  const amountMinor = toMinorUnits(payload.amount, currency);

  if (amountMinor <= 0) {
    throw new AppError(400, "Expense amount must be greater than zero.", "INVALID_AMOUNT");
  }

  let receiptUrl = "";
  let receiptOriginalName = "";
  if (req.file) {
    const stored = await storeUploadedFile(req.file, req.user._id, "receipts");
    receiptUrl = stored.url;
    receiptOriginalName = stored.originalName;
  }

  const expense = await Expense.create({
    user: req.user._id,
    expenseDate: payload.expenseDate ? new Date(payload.expenseDate) : new Date(),
    merchant: payload.merchant,
    category: payload.category || "Other",
    amount: fromMinorUnits(amountMinor, currency),
    amountMinor,
    currency,
    description: payload.description || "",
    paymentMethod: payload.paymentMethod || "Card",
    receiptUrl,
    receiptOriginalName,
    notes: payload.notes || "",
    aiSuggestedCategory: payload.aiSuggestedCategory || "",
    aiConfidence: payload.aiConfidence ?? null,
  });

  await createNotification({
    userId: req.user._id,
    type: "expense_added",
    title: `Expense recorded: ${expense.merchant}`,
    message: `${expense.currency} ${expense.amount.toFixed(2)} under ${expense.category}.`,
    link: "/expenses",
    metadata: { expenseId: expense._id },
    userPreferences: req.user.notificationPreferences,
  });

  await recordAuditLog({
    userId: req.user._id,
    action: "EXPENSE_CREATED",
    entityType: "Expense",
    entityId: expense._id,
    details: { merchant: expense.merchant, amount: expense.amount, category: expense.category },
  });

  res.status(201).json(expense);
});

// PUT /api/expenses/:id
exports.updateExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!expense) {
    throw new AppError(404, "Expense not found.", "EXPENSE_NOT_FOUND");
  }

  const payload = req.body;
  if (payload.expenseDate !== undefined) {
    expense.expenseDate = payload.expenseDate ? new Date(payload.expenseDate) : expense.expenseDate;
  }
  if (payload.merchant !== undefined) expense.merchant = payload.merchant;
  if (payload.category !== undefined) expense.category = payload.category;
  if (payload.currency !== undefined) expense.currency = payload.currency.toUpperCase();
  if (payload.amount !== undefined) {
    const minor = toMinorUnits(payload.amount, expense.currency);
    if (minor <= 0) {
      throw new AppError(400, "Expense amount must be greater than zero.", "INVALID_AMOUNT");
    }
    expense.amountMinor = minor;
    expense.amount = fromMinorUnits(minor, expense.currency);
  }
  if (payload.description !== undefined) expense.description = payload.description;
  if (payload.paymentMethod !== undefined) expense.paymentMethod = payload.paymentMethod;
  if (payload.notes !== undefined) expense.notes = payload.notes;

  if (req.file) {
    const stored = await storeUploadedFile(req.file, req.user._id, "receipts");
    expense.receiptUrl = stored.url;
    expense.receiptOriginalName = stored.originalName;
  }

  await expense.save();
  res.json(expense);
});

// DELETE /api/expenses/:id
exports.deleteExpense = asyncHandler(async (req, res) => {
  const deleted = await Expense.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!deleted) {
    throw new AppError(404, "Expense not found.", "EXPENSE_NOT_FOUND");
  }

  await recordAuditLog({
    userId: req.user._id,
    action: "EXPENSE_DELETED",
    entityType: "Expense",
    entityId: deleted._id,
    details: { merchant: deleted.merchant, amount: deleted.amount },
  });

  res.json({ message: "Expense deleted successfully." });
});
