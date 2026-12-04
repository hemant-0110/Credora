const Customer = require("../models/Customer");
const Invoice = require("../models/Invoice");
const Payment = require("../models/Payment");
const { AppError, asyncHandler } = require("../utils/errors");
const { fromMinorUnits } = require("../utils/money");
const { recordAuditLog } = require("../utils/notifications");

// GET /api/customers
exports.getCustomers = asyncHandler(async (req, res) => {
  const { q = "", archived = "false", page = 1, limit = 50 } = req.query;

  const query = { user: req.user._id };
  if (archived === "true") {
    query.isArchived = true;
  } else if (archived !== "all") {
    query.isArchived = false;
  }

  if (q && String(q).trim()) {
    const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = [
      { name: regex },
      { email: regex },
      { businessName: regex },
      { phone: regex },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [customers, totalCount, invoiceStats] = await Promise.all([
    Customer.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    Customer.countDocuments(query),
    Invoice.aggregate([
      { $match: { user: req.user._id, customer: { $ne: null }, status: { $ne: "Cancelled" } } },
      {
        $group: {
          _id: "$customer",
          invoiceCount: { $sum: 1 },
          totalBilledMinor: { $sum: "$totalMinor" },
          outstandingMinor: { $sum: "$balanceDueMinor" },
          paidMinor: { $sum: "$amountPaidMinor" },
        },
      },
    ]),
  ]);

  const statsMap = new Map(invoiceStats.map((s) => [String(s._id), s]));

  const enriched = customers.map((customer) => {
    const st = statsMap.get(String(customer._id));
    return {
      ...customer,
      invoiceCount: st?.invoiceCount || 0,
      totalBilled: fromMinorUnits(st?.totalBilledMinor || 0),
      outstandingBalance: fromMinorUnits(st?.outstandingMinor || 0),
      totalPaid: fromMinorUnits(st?.paidMinor || 0),
    };
  });

  res.json({
    customers: enriched,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: totalCount,
      pages: Math.ceil(totalCount / limitNum) || 1,
    },
  });
});

// POST /api/customers
exports.createCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.create({
    ...req.body,
    user: req.user._id,
  });

  await recordAuditLog({
    userId: req.user._id,
    action: "CUSTOMER_CREATED",
    entityType: "Customer",
    entityId: customer._id,
    details: { name: customer.name },
  });

  res.status(201).json(customer);
});

// GET /api/customers/:id
exports.getCustomerById = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).lean();

  if (!customer) {
    throw new AppError(404, "Customer not found.", "CUSTOMER_NOT_FOUND");
  }

  const [invoices, payments] = await Promise.all([
    Invoice.find({ user: req.user._id, customer: customer._id })
      .sort({ invoiceDate: -1 })
      .lean(),
    Payment.find({ user: req.user._id, customer: customer._id })
      .populate("invoice", "invoiceNumber currency")
      .sort({ paymentDate: -1 })
      .lean(),
  ]);

  const activeInvoices = invoices.filter((inv) => inv.status !== "Cancelled");
  const totalBilledMinor = activeInvoices.reduce((acc, inv) => acc + (inv.totalMinor || 0), 0);
  const outstandingMinor = activeInvoices.reduce((acc, inv) => acc + (inv.balanceDueMinor || 0), 0);
  const totalPaidMinor = activeInvoices.reduce((acc, inv) => acc + (inv.amountPaidMinor || 0), 0);

  res.json({
    customer,
    invoices,
    payments,
    metrics: {
      invoiceCount: invoices.length,
      totalBilled: fromMinorUnits(totalBilledMinor),
      totalPaid: fromMinorUnits(totalPaidMinor),
      outstandingBalance: fromMinorUnits(outstandingMinor),
    },
  });
});

// PUT /api/customers/:id
exports.updateCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!customer) {
    throw new AppError(404, "Customer not found.", "CUSTOMER_NOT_FOUND");
  }

  const allowedFields = [
    "name",
    "email",
    "phone",
    "businessName",
    "billingAddress",
    "taxId",
    "notes",
    "isArchived",
  ];
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      customer[field] = req.body[field];
    }
  });

  await customer.save();
  res.json(customer);
});

// DELETE /api/customers/:id
exports.deleteCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!customer) {
    throw new AppError(404, "Customer not found.", "CUSTOMER_NOT_FOUND");
  }

  const [invoiceCount, paymentCount] = await Promise.all([
    Invoice.countDocuments({ user: req.user._id, customer: customer._id }),
    Payment.countDocuments({ user: req.user._id, customer: customer._id }),
  ]);

  if (invoiceCount > 0 || paymentCount > 0) {
    if (req.query.archive === "true") {
      customer.isArchived = true;
      await customer.save();
      return res.json({
        message: "Customer has existing financial records and was archived instead of deleted.",
        archived: true,
        customer,
      });
    }

    throw new AppError(
      409,
      "Cannot delete customer with existing invoices or payments. Archive the customer instead.",
      "CUSTOMER_HAS_RECORDS"
    );
  }

  await Customer.deleteOne({ _id: customer._id, user: req.user._id });
  res.json({ message: "Customer deleted successfully.", deleted: true });
});
