const Invoice = require("../models/Invoice");
const Expense = require("../models/Expense");
const Payment = require("../models/Payment");
const Customer = require("../models/Customer");
const BusinessProfile = require("../models/BusinessProfile");
const { asyncHandler, AppError } = require("../utils/errors");
const { fromMinorUnits } = require("../utils/money");
const { generateReportPdfBuffer } = require("../utils/pdf");
const { syncOverdueInvoicesForUser } = require("./invoiceController");

const resolveDateRange = (query = {}) => {
  const { range = "30d", startDate, endDate } = query;
  const now = new Date();
  let start = null;
  let end = new Date(now);
  end.setHours(23, 59, 59, 999);

  if (range === "7d") {
    start = new Date(now);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  } else if (range === "30d") {
    start = new Date(now);
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
  } else if (range === "90d") {
    start = new Date(now);
    start.setDate(start.getDate() - 89);
    start.setHours(0, 0, 0, 0);
  } else if (range === "year") {
    start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
  } else if (range === "all") {
    start = new Date(2000, 0, 1, 0, 0, 0, 0);
  } else if (range === "custom" && (startDate || endDate)) {
    start = startDate ? new Date(startDate) : new Date(2000, 0, 1);
    start.setHours(0, 0, 0, 0);
    if (endDate) {
      end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
    }
  } else {
    start = new Date(now);
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
  }

  const durationMs = Math.max(24 * 60 * 60 * 1000, end.getTime() - start.getTime());
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - durationMs);

  return { start, end, prevStart, prevEnd, range };
};

const monthKey = (dateValue) => {
  const d = new Date(dateValue);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const monthLabel = (key) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "2-digit",
  });
};

const buildMonthlyTimeline = (invoices, expenses, payments) => {
  const map = new Map();

  // Always seed last 6 months for clean chronological axis when data exists
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = monthKey(d);
    map.set(key, {
      monthKey: key,
      month: monthLabel(key),
      invoiced: 0,
      collected: 0,
      expenses: 0,
      outstanding: 0,
    });
  }

  const ensureKey = (key) => {
    if (!map.has(key)) {
      map.set(key, {
        monthKey: key,
        month: monthLabel(key),
        invoiced: 0,
        collected: 0,
        expenses: 0,
        outstanding: 0,
      });
    }
    return map.get(key);
  };

  invoices
    .filter((inv) => inv.status !== "Cancelled")
    .forEach((inv) => {
      const bucket = ensureKey(monthKey(inv.invoiceDate || inv.createdAt));
      bucket.invoiced += inv.totalMinor || 0;
      bucket.outstanding += inv.balanceDueMinor || 0;
    });

  payments
    .filter((p) => p.type === "payment" && p.status === "completed")
    .forEach((p) => {
      const bucket = ensureKey(monthKey(p.paymentDate || p.createdAt));
      bucket.collected += p.amountMinor || 0;
    });

  expenses.forEach((exp) => {
    const bucket = ensureKey(monthKey(exp.expenseDate || exp.createdAt));
    bucket.expenses += exp.amountMinor || 0;
  });

  return Array.from(map.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((row) => ({
      month: row.month,
      monthKey: row.monthKey,
      revenue: fromMinorUnits(row.collected),
      invoiced: fromMinorUnits(row.invoiced),
      expenses: fromMinorUnits(row.expenses),
      netProfit: fromMinorUnits(row.collected - row.expenses),
      outstanding: fromMinorUnits(row.outstanding),
    }));
};

const computePeriodStats = async (userId, start, end, currency = null) => {
  const invMatch = {
    user: userId,
    invoiceDate: { $gte: start, $lte: end },
    status: { $ne: "Cancelled" },
  };
  const expMatch = {
    user: userId,
    expenseDate: { $gte: start, $lte: end },
  };
  const payMatch = {
    user: userId,
    paymentDate: { $gte: start, $lte: end },
    type: "payment",
    status: "completed",
  };

  if (currency && currency !== "ALL") {
    invMatch.currency = currency;
    expMatch.currency = currency;
    payMatch.currency = currency;
  }

  const [invoices, expenses, payments] = await Promise.all([
    Invoice.find(invMatch).sort({ invoiceDate: -1 }).lean(),
    Expense.find(expMatch).sort({ expenseDate: -1 }).lean(),
    Payment.find(payMatch)
      .populate("invoice", "invoiceNumber billTo currency")
      .sort({ paymentDate: -1 })
      .lean(),
  ]);

  const totalInvoicedMinor = invoices.reduce((s, inv) => s + (inv.totalMinor || 0), 0);
  const outstandingMinor = invoices.reduce((s, inv) => s + (inv.balanceDueMinor || 0), 0);
  const overdueMinor = invoices
    .filter((inv) => inv.status === "Overdue")
    .reduce((s, inv) => s + (inv.balanceDueMinor || 0), 0);
  const collectedMinor = payments.reduce((s, p) => s + (p.amountMinor || 0), 0);
  const totalExpensesMinor = expenses.reduce((s, e) => s + (e.amountMinor || 0), 0);
  const taxCollectedMinor = invoices
    .filter((inv) => inv.status === "Paid" || inv.status === "Partially Paid")
    .reduce((s, inv) => s + (inv.taxTotalMinor || 0), 0);

  return {
    invoices,
    expenses,
    payments,
    totalInvoicedMinor,
    outstandingMinor,
    overdueMinor,
    collectedMinor,
    totalExpensesMinor,
    netProfitMinor: collectedMinor - totalExpensesMinor,
    taxCollectedMinor,
  };
};

// GET /api/reports/overview
exports.getOverviewReport = asyncHandler(async (req, res) => {
  await syncOverdueInvoicesForUser(req.user);

  const { start, end, prevStart, prevEnd, range } = resolveDateRange(req.query);
  const currencyFilter = req.query.currency ? String(req.query.currency).toUpperCase() : null;

  const [current, previous, allInvoices, allExpenses, allPayments, profile, customerCount] =
    await Promise.all([
      computePeriodStats(req.user._id, start, end, currencyFilter),
      computePeriodStats(req.user._id, prevStart, prevEnd, currencyFilter),
      Invoice.find({
        user: req.user._id,
        ...(currencyFilter && currencyFilter !== "ALL" ? { currency: currencyFilter } : {}),
      })
        .sort({ invoiceDate: -1 })
        .lean(),
      Expense.find({
        user: req.user._id,
        ...(currencyFilter && currencyFilter !== "ALL" ? { currency: currencyFilter } : {}),
      })
        .sort({ expenseDate: -1 })
        .lean(),
      Payment.find({
        user: req.user._id,
        ...(currencyFilter && currencyFilter !== "ALL" ? { currency: currencyFilter } : {}),
      })
        .populate("invoice", "invoiceNumber billTo currency")
        .sort({ paymentDate: -1 })
        .lean(),
      BusinessProfile.findOne({ user: req.user._id }).lean(),
      Customer.countDocuments({ user: req.user._id, isArchived: false }),
    ]);

  // Current month revenue
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  const thisMonthCollectedMinor = allPayments
    .filter(
      (p) =>
        p.type === "payment" &&
        p.status === "completed" &&
        new Date(p.paymentDate) >= monthStart
    )
    .reduce((s, p) => s + (p.amountMinor || 0), 0);

  const lastMonthCollectedMinor = allPayments
    .filter(
      (p) =>
        p.type === "payment" &&
        p.status === "completed" &&
        new Date(p.paymentDate) >= prevMonthStart &&
        new Date(p.paymentDate) <= prevMonthEnd
    )
    .reduce((s, p) => s + (p.amountMinor || 0), 0);

  const revenueGrowthPct =
    previous.collectedMinor > 0
      ? Number(
          (((current.collectedMinor - previous.collectedMinor) / previous.collectedMinor) * 100).toFixed(1)
        )
      : current.collectedMinor > 0
      ? 100
      : 0;

  // Payment status breakdown
  const statusMap = new Map();
  allInvoices.forEach((inv) => {
    const key = inv.status || "Draft";
    if (!statusMap.has(key)) statusMap.set(key, { status: key, count: 0, amountMinor: 0 });
    const entry = statusMap.get(key);
    entry.count += 1;
    entry.amountMinor += inv.totalMinor || 0;
  });

  // Expense categories breakdown (period)
  const expCatMap = new Map();
  current.expenses.forEach((exp) => {
    const cat = exp.category || "Other";
    if (!expCatMap.has(cat)) expCatMap.set(cat, { category: cat, amountMinor: 0, count: 0 });
    const entry = expCatMap.get(cat);
    entry.amountMinor += exp.amountMinor || 0;
    entry.count += 1;
  });

  // Top customers by invoiced/paid
  const custAgg = new Map();
  allInvoices
    .filter((inv) => inv.status !== "Cancelled")
    .forEach((inv) => {
      const key = String(inv.customer || inv.billTo?.clientName || "Unknown");
      if (!custAgg.has(key)) {
        custAgg.set(key, {
          name: inv.billTo?.clientName || "Unknown Client",
          email: inv.billTo?.email || "",
          totalBilledMinor: 0,
          totalPaidMinor: 0,
          outstandingMinor: 0,
          invoiceCount: 0,
        });
      }
      const c = custAgg.get(key);
      c.totalBilledMinor += inv.totalMinor || 0;
      c.totalPaidMinor += inv.amountPaidMinor || 0;
      c.outstandingMinor += inv.balanceDueMinor || 0;
      c.invoiceCount += 1;
    });

  const topCustomers = Array.from(custAgg.values())
    .sort((a, b) => b.totalBilledMinor - a.totalBilledMinor)
    .slice(0, 5)
    .map((c) => ({
      name: c.name,
      email: c.email,
      invoiceCount: c.invoiceCount,
      totalBilled: fromMinorUnits(c.totalBilledMinor),
      totalPaid: fromMinorUnits(c.totalPaidMinor),
      outstanding: fromMinorUnits(c.outstandingMinor),
    }));

  // Recent transactions (payments + expenses combined chronologically)
  const recentTransactions = [
    ...allPayments.slice(0, 10).map((p) => ({
      id: p._id,
      kind: p.type === "refund" ? "refund" : "payment",
      title:
        p.type === "refund"
          ? `Refund — ${p.invoice?.invoiceNumber || "Invoice"}`
          : `Payment — ${p.invoice?.invoiceNumber || "Invoice"}`,
      subtitle: p.invoice?.billTo?.clientName || p.paymentMethod,
      amount: p.amount,
      currency: p.currency,
      date: p.paymentDate,
    })),
    ...allExpenses.slice(0, 10).map((e) => ({
      id: e._id,
      kind: "expense",
      title: e.merchant,
      subtitle: e.category,
      amount: e.amount,
      currency: e.currency,
      date: e.expenseDate,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8);

  const timeline = buildMonthlyTimeline(allInvoices, allExpenses, allPayments);

  const pendingInvoices = allInvoices.filter((inv) =>
    ["Sent", "Viewed", "Partially Paid"].includes(inv.status)
  );
  const overdueInvoices = allInvoices.filter((inv) => inv.status === "Overdue");

  res.json({
    range,
    currency: currencyFilter || profile?.defaultCurrency || "USD",
    hasAnyData: allInvoices.length > 0 || allExpenses.length > 0 || customerCount > 0,
    kpis: {
      totalRevenue: fromMinorUnits(current.collectedMinor),
      totalInvoiced: fromMinorUnits(current.totalInvoicedMinor),
      totalCollectedPayments: fromMinorUnits(current.collectedMinor),
      totalOutstandingInvoices: fromMinorUnits(
        allInvoices
          .filter((i) => !["Paid", "Cancelled", "Draft"].includes(i.status))
          .reduce((s, i) => s + (i.balanceDueMinor || 0), 0)
      ),
      totalExpenses: fromMinorUnits(current.totalExpensesMinor),
      netProfit: fromMinorUnits(current.netProfitMinor),
      monthlyRevenue: fromMinorUnits(thisMonthCollectedMinor),
      previousMonthRevenue: fromMinorUnits(lastMonthCollectedMinor),
      revenueGrowthPct,
      pendingPaymentsCount: pendingInvoices.length,
      pendingPaymentsAmount: fromMinorUnits(
        pendingInvoices.reduce((s, i) => s + (i.balanceDueMinor || 0), 0)
      ),
      overdueInvoicesCount: overdueInvoices.length,
      overdueInvoicesAmount: fromMinorUnits(
        overdueInvoices.reduce((s, i) => s + (i.balanceDueMinor || 0), 0)
      ),
      totalInvoicesCount: allInvoices.length,
      customerCount,
    },
    charts: {
      revenueVsExpenses: timeline.map((t) => ({
        month: t.month,
        revenue: t.revenue,
        expenses: t.expenses,
      })),
      monthlyIncome: timeline.map((t) => ({
        month: t.month,
        income: t.revenue,
        invoiced: t.invoiced,
      })),
      paymentStatusBreakdown: Array.from(statusMap.values()).map((s) => ({
        status: s.status,
        count: s.count,
        amount: fromMinorUnits(s.amountMinor),
      })),
      expenseCategories: Array.from(expCatMap.values())
        .sort((a, b) => b.amountMinor - a.amountMinor)
        .map((c) => ({
          category: c.category,
          amount: fromMinorUnits(c.amountMinor),
          count: c.count,
        })),
      outstandingTrends: timeline.map((t) => ({
        month: t.month,
        outstanding: t.outstanding,
      })),
    },
    recentInvoices: allInvoices.slice(0, 6),
    recentTransactions,
    topCustomers,
    calculationRules: {
      revenue: "Sum of completed non-refunded payment records within the selected date range.",
      outstanding: "Remaining balanceDue across Sent, Viewed, Partially Paid, and Overdue invoices.",
      expenses: "Sum of recorded expenses within the selected date range.",
      netProfit: "Collected payments minus recorded expenses in the selected period.",
    },
  });
});

// GET /api/reports/revenue
exports.getRevenueReport = asyncHandler(async (req, res) => {
  const { start, end, prevStart, prevEnd } = resolveDateRange(req.query);
  const currency = req.query.currency ? String(req.query.currency).toUpperCase() : null;

  const [curr, prev] = await Promise.all([
    computePeriodStats(req.user._id, start, end, currency),
    computePeriodStats(req.user._id, prevStart, prevEnd, currency),
  ]);

  const timeline = buildMonthlyTimeline(curr.invoices, [], curr.payments);

  res.json({
    period: { start, end },
    totals: {
      invoiced: fromMinorUnits(curr.totalInvoicedMinor),
      collected: fromMinorUnits(curr.collectedMinor),
      outstanding: fromMinorUnits(curr.outstandingMinor),
      previousCollected: fromMinorUnits(prev.collectedMinor),
      growthPct:
        prev.collectedMinor > 0
          ? Number((((curr.collectedMinor - prev.collectedMinor) / prev.collectedMinor) * 100).toFixed(1))
          : curr.collectedMinor > 0
          ? 100
          : 0,
    },
    timeline,
    invoices: curr.invoices,
  });
});

// GET /api/reports/expenses
exports.getExpenseReport = asyncHandler(async (req, res) => {
  const { start, end, prevStart, prevEnd } = resolveDateRange(req.query);
  const currency = req.query.currency ? String(req.query.currency).toUpperCase() : null;

  const [curr, prev] = await Promise.all([
    computePeriodStats(req.user._id, start, end, currency),
    computePeriodStats(req.user._id, prevStart, prevEnd, currency),
  ]);

  const catMap = new Map();
  curr.expenses.forEach((e) => {
    const k = e.category || "Other";
    if (!catMap.has(k)) catMap.set(k, { category: k, totalMinor: 0, count: 0 });
    const row = catMap.get(k);
    row.totalMinor += e.amountMinor || 0;
    row.count += 1;
  });

  const timeline = buildMonthlyTimeline([], curr.expenses, []);

  res.json({
    period: { start, end },
    totals: {
      totalExpenses: fromMinorUnits(curr.totalExpensesMinor),
      previousExpenses: fromMinorUnits(prev.totalExpensesMinor),
      count: curr.expenses.length,
    },
    byCategory: Array.from(catMap.values())
      .sort((a, b) => b.totalMinor - a.totalMinor)
      .map((c) => ({
        category: c.category,
        total: fromMinorUnits(c.totalMinor),
        count: c.count,
      })),
    timeline,
    expenses: curr.expenses,
  });
});

// GET /api/reports/profit-loss
exports.getProfitLossReport = asyncHandler(async (req, res) => {
  const { start, end, prevStart, prevEnd } = resolveDateRange(req.query);
  const currency = req.query.currency ? String(req.query.currency).toUpperCase() : null;

  const [curr, prev] = await Promise.all([
    computePeriodStats(req.user._id, start, end, currency),
    computePeriodStats(req.user._id, prevStart, prevEnd, currency),
  ]);

  const timeline = buildMonthlyTimeline(curr.invoices, curr.expenses, curr.payments);
  const revenue = fromMinorUnits(curr.collectedMinor);
  const expenses = fromMinorUnits(curr.totalExpensesMinor);
  const netProfit = fromMinorUnits(curr.netProfitMinor);
  const profitMarginPct = revenue > 0 ? Number(((netProfit / revenue) * 100).toFixed(1)) : 0;

  res.json({
    period: { start, end },
    summary: {
      revenue,
      invoiced: fromMinorUnits(curr.totalInvoicedMinor),
      expenses,
      netProfit,
      profitMarginPct,
      previousNetProfit: fromMinorUnits(prev.netProfitMinor),
      taxTotal: fromMinorUnits(curr.taxCollectedMinor),
    },
    timeline,
    calculationRules: {
      revenue: "Cash basis — sum of completed payments received in the period.",
      expenses: "Sum of all recorded expenses in the period.",
      netProfit: "Collected Revenue minus Total Expenses.",
      profitMarginPct: "(Net Profit / Collected Revenue) * 100.",
    },
  });
});

// GET /api/reports/detailed (outstanding, customer revenue, tax summary)
exports.getDetailedReports = asyncHandler(async (req, res) => {
  await syncOverdueInvoicesForUser(req.user);
  const { start, end } = resolveDateRange(req.query);
  const currency = req.query.currency ? String(req.query.currency).toUpperCase() : null;

  const invFilter = {
    user: req.user._id,
    ...(currency && currency !== "ALL" ? { currency } : {}),
  };

  const [allInvoices, periodInvoices] = await Promise.all([
    Invoice.find(invFilter).sort({ dueDate: 1 }).lean(),
    Invoice.find({
      ...invFilter,
      invoiceDate: { $gte: start, $lte: end },
      status: { $ne: "Cancelled" },
    }).lean(),
  ]);

  const outstandingInvoices = allInvoices.filter(
    (inv) => !["Paid", "Cancelled", "Draft"].includes(inv.status) && (inv.balanceDueMinor || 0) > 0
  );

  // Customer revenue breakdown
  const customerMap = new Map();
  periodInvoices.forEach((inv) => {
    const key = String(inv.customer || inv.billTo?.clientName || "Unknown");
    if (!customerMap.has(key)) {
      customerMap.set(key, {
        customerName: inv.billTo?.clientName || "Unknown",
        email: inv.billTo?.email || "",
        invoiceCount: 0,
        billedMinor: 0,
        paidMinor: 0,
        outstandingMinor: 0,
      });
    }
    const row = customerMap.get(key);
    row.invoiceCount += 1;
    row.billedMinor += inv.totalMinor || 0;
    row.paidMinor += inv.amountPaidMinor || 0;
    row.outstandingMinor += inv.balanceDueMinor || 0;
  });

  // Tax summary
  const taxSubtotalMinor = periodInvoices.reduce((s, inv) => s + (inv.subtotalMinor || 0), 0);
  const taxTotalMinor = periodInvoices.reduce((s, inv) => s + (inv.taxTotalMinor || 0), 0);
  const paidTaxMinor = periodInvoices
    .filter((inv) => inv.status === "Paid")
    .reduce((s, inv) => s + (inv.taxTotalMinor || 0), 0);

  res.json({
    outstanding: {
      count: outstandingInvoices.length,
      totalBalance: fromMinorUnits(
        outstandingInvoices.reduce((s, inv) => s + (inv.balanceDueMinor || 0), 0)
      ),
      invoices: outstandingInvoices,
    },
    customerRevenue: Array.from(customerMap.values())
      .sort((a, b) => b.billedMinor - a.billedMinor)
      .map((c) => ({
        customerName: c.customerName,
        email: c.email,
        invoiceCount: c.invoiceCount,
        totalBilled: fromMinorUnits(c.billedMinor),
        totalPaid: fromMinorUnits(c.paidMinor),
        outstandingBalance: fromMinorUnits(c.outstandingMinor),
      })),
    taxSummary: {
      invoiceCount: periodInvoices.length,
      taxableSubtotal: fromMinorUnits(taxSubtotalMinor),
      totalTaxBilled: fromMinorUnits(taxTotalMinor),
      taxOnPaidInvoices: fromMinorUnits(paidTaxMinor),
    },
  });
});

// GET /api/reports/export?type=profit-loss&format=csv|pdf
exports.exportReport = asyncHandler(async (req, res) => {
  const { type = "profit-loss", format = "csv" } = req.query;
  const { start, end } = resolveDateRange(req.query);
  const currency = req.query.currency ? String(req.query.currency).toUpperCase() : null;

  const stats = await computePeriodStats(req.user._id, start, end, currency);

  let title = "Credora Financial Report";
  let columns = [];
  let rows = [];
  let summaryRows = [];

  if (type === "expenses") {
    title = "Expense Report";
    columns = [
      { key: "date", label: "Date" },
      { key: "merchant", label: "Merchant" },
      { key: "category", label: "Category" },
      { key: "method", label: "Method" },
      { key: "amount", label: "Amount" },
    ];
    rows = stats.expenses.map((e) => ({
      date: new Date(e.expenseDate).toISOString().split("T")[0],
      merchant: e.merchant,
      category: e.category,
      method: e.paymentMethod,
      amount: `${e.currency} ${e.amount.toFixed(2)}`,
    }));
    summaryRows = [
      { label: "Total Expenses", value: fromMinorUnits(stats.totalExpensesMinor).toFixed(2) },
      { label: "Expense Count", value: stats.expenses.length },
    ];
  } else if (type === "revenue" || type === "outstanding") {
    const filtered =
      type === "outstanding"
        ? stats.invoices.filter((i) => i.balanceDueMinor > 0 && i.status !== "Draft")
        : stats.invoices;
    title = type === "outstanding" ? "Outstanding Invoices Report" : "Revenue Report";
    columns = [
      { key: "invoiceNumber", label: "Invoice #" },
      { key: "client", label: "Client" },
      { key: "status", label: "Status" },
      { key: "total", label: "Total" },
      { key: "balanceDue", label: "Balance Due" },
    ];
    rows = filtered.map((inv) => ({
      invoiceNumber: inv.invoiceNumber,
      client: inv.billTo?.clientName || "",
      status: inv.status,
      total: `${inv.currency} ${inv.total.toFixed(2)}`,
      balanceDue: `${inv.currency} ${inv.balanceDue.toFixed(2)}`,
    }));
    summaryRows = [
      { label: "Total Invoiced", value: fromMinorUnits(stats.totalInvoicedMinor).toFixed(2) },
      { label: "Total Collected", value: fromMinorUnits(stats.collectedMinor).toFixed(2) },
      { label: "Total Outstanding", value: fromMinorUnits(stats.outstandingMinor).toFixed(2) },
    ];
  } else {
    title = "Profit & Loss Summary";
    const timeline = buildMonthlyTimeline(stats.invoices, stats.expenses, stats.payments);
    columns = [
      { key: "month", label: "Month" },
      { key: "revenue", label: "Collected Revenue" },
      { key: "expenses", label: "Expenses" },
      { key: "netProfit", label: "Net Profit" },
    ];
    rows = timeline.map((t) => ({
      month: t.month,
      revenue: t.revenue.toFixed(2),
      expenses: t.expenses.toFixed(2),
      netProfit: t.netProfit.toFixed(2),
    }));
    summaryRows = [
      { label: "Collected Revenue", value: fromMinorUnits(stats.collectedMinor).toFixed(2) },
      { label: "Total Expenses", value: fromMinorUnits(stats.totalExpensesMinor).toFixed(2) },
      { label: "Net Profit", value: fromMinorUnits(stats.netProfitMinor).toFixed(2) },
    ];
  }

  if (format === "pdf") {
    const pdfBuffer = await generateReportPdfBuffer({
      title,
      subtitle: `Period: ${start.toISOString().split("T")[0]} to ${end.toISOString().split("T")[0]}`,
      columns,
      rows,
      summaryRows,
    });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="credora-${type}-report.pdf"`);
    return res.send(pdfBuffer);
  }

  if (format === "csv") {
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const header = columns.map((c) => escapeCsv(c.label)).join(",");
    const body = rows
      .map((r) => columns.map((c) => escapeCsv(r[c.key])).join(","))
      .join("\n");
    const csv = `${header}\n${body}`;
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="credora-${type}-report.csv"`);
    return res.send(csv);
  }

  throw new AppError(400, "Unsupported export format. Use 'csv' or 'pdf'.", "INVALID_FORMAT");
});
