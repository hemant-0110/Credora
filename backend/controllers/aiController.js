const Invoice = require("../models/Invoice");
const Expense = require("../models/Expense");
const Payment = require("../models/Payment");
const Customer = require("../models/Customer");
const BusinessProfile = require("../models/BusinessProfile");
const { getServiceStatus } = require("../config/env");
const { AppError, asyncHandler } = require("../utils/errors");
const aiProvider = require("../utils/aiProvider");
const { calculateInvoiceFinancials, fromMinorUnits } = require("../utils/money");
const { getQuotaSummary } = require("../utils/quotaGuard");
const { sendEmail } = require("../utils/mailer");
const { createNotification, recordAuditLog } = require("../utils/notifications");
const {
  aiGeneratedInvoiceSchema,
  aiExpenseCategoriseSchema,
  aiDocumentExtractionSchema,
  aiInsightsSchema,
} = require("../validators/schemas");
const { EXPENSE_CATEGORIES } = require("../models/Expense");

// GET /api/ai/status
exports.getAiStatus = asyncHandler(async (req, res) => {
  const status = getServiceStatus();
  const quota = await getQuotaSummary();
  res.json({
    ...status.ai,
    emailConfigured: status.email.configured,
    quota,
  });
});

// POST /api/ai/generate-invoice  (also mounted at /api/ai/parse-text)
exports.generateInvoiceFromText = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || !String(text).trim()) {
    throw new AppError(400, "Please provide a description or text to extract invoice details.", "MISSING_TEXT");
  }

  const profile = await BusinessProfile.findOne({ user: req.user._id }).lean();
  const defaultCurrency = profile?.defaultCurrency || "USD";

  const prompt = `
Analyze the user's invoice request and extract structured invoice fields.
Default currency if unspecified: ${defaultCurrency}.
Respond ONLY with a valid JSON object matching this exact schema:
{
  "clientName": "string",
  "email": "string (empty string if unknown)",
  "address": "string (empty string if unknown)",
  "phone": "string (empty string if unknown)",
  "currency": "3-letter ISO currency code e.g. USD, INR, EUR, GBP",
  "paymentTerms": "string e.g. Net 15, Net 30, Due on receipt",
  "dueInDays": number (integer, e.g. 15),
  "notes": "string",
  "items": [
    {
      "name": "string",
      "description": "string",
      "quantity": number (> 0),
      "unitPrice": number (>= 0),
      "taxPercent": number (0-100)
    }
  ]
}

User request:
---
${String(text).slice(0, 6000)}
---
`;

  const extracted = await aiProvider.generateAiJson({
    prompt,
    systemPrompt: "You are a precise financial data extraction engine. Never invent prices or items not implied by the text. Output JSON only.",
    schema: aiGeneratedInvoiceSchema,
  });

  const financials = calculateInvoiceFinancials({
    items: extracted.items,
    discountType: "none",
    discountValue: 0,
    currency: extracted.currency || defaultCurrency,
    amountPaidMinor: 0,
  });

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + (extracted.dueInDays ?? 15));

  res.status(200).json({
    preview: {
      clientName: extracted.clientName,
      email: extracted.email,
      address: extracted.address,
      phone: extracted.phone,
      currency: extracted.currency || defaultCurrency,
      paymentTerms: extracted.paymentTerms || "Net 15",
      dueDate: dueDate.toISOString().split("T")[0],
      notes: extracted.notes || "",
      items: financials.items,
      subtotal: financials.subtotal,
      taxTotal: financials.taxTotal,
      total: financials.total,
    },
    // Flat compatibility keys for legacy callers
    clientName: extracted.clientName,
    email: extracted.email,
    address: extracted.address,
    currency: extracted.currency || defaultCurrency,
    paymentTerms: extracted.paymentTerms || "Net 15",
    dueDate: dueDate.toISOString().split("T")[0],
    items: financials.items,
    subtotal: financials.subtotal,
    taxTotal: financials.taxTotal,
    total: financials.total,
    requiresConfirmation: true,
  });
});

// POST /api/ai/financial-assistant
exports.financialAssistant = asyncHandler(async (req, res) => {
  const { question } = req.body;
  if (!question || !String(question).trim()) {
    throw new AppError(400, "Please enter a financial question.", "MISSING_QUESTION");
  }

  const [invoices, expenses, payments, customers, profile] = await Promise.all([
    Invoice.find({ user: req.user._id }).sort({ invoiceDate: -1 }).lean(),
    Expense.find({ user: req.user._id }).sort({ expenseDate: -1 }).lean(),
    Payment.find({ user: req.user._id, type: "payment", status: "completed" })
      .sort({ paymentDate: -1 })
      .lean(),
    Customer.find({ user: req.user._id }).lean(),
    BusinessProfile.findOne({ user: req.user._id }).lean(),
  ]);

  const currency = profile?.defaultCurrency || "USD";
  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  const activeInvoices = invoices.filter((inv) => inv.status !== "Cancelled");
  const overdueInvoices = activeInvoices.filter((inv) => inv.status === "Overdue");
  const outstandingInvoices = activeInvoices.filter(
    (inv) => !["Paid", "Draft", "Cancelled"].includes(inv.status) && inv.balanceDueMinor > 0
  );

  const thisMonthRevenueMinor = payments
    .filter((p) => new Date(p.paymentDate) >= thisMonthStart)
    .reduce((s, p) => s + (p.amountMinor || 0), 0);

  const lastMonthRevenueMinor = payments
    .filter((p) => {
      const d = new Date(p.paymentDate);
      return d >= lastMonthStart && d <= lastMonthEnd;
    })
    .reduce((s, p) => s + (p.amountMinor || 0), 0);

  const totalCollectedMinor = payments.reduce((s, p) => s + (p.amountMinor || 0), 0);
  const totalExpensesMinor = expenses.reduce((s, e) => s + (e.amountMinor || 0), 0);
  const totalOutstandingMinor = outstandingInvoices.reduce(
    (s, i) => s + (i.balanceDueMinor || 0),
    0
  );

  // Customer balances
  const customerOwedMap = new Map();
  outstandingInvoices.forEach((inv) => {
    const name = inv.billTo?.clientName || "Unknown Client";
    customerOwedMap.set(name, (customerOwedMap.get(name) || 0) + (inv.balanceDueMinor || 0));
  });
  const topDebtors = Array.from(customerOwedMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, minor]) => ({ clientName: name, amountOwed: fromMinorUnits(minor, currency) }));

  // Expense categories
  const expCatMap = new Map();
  expenses.forEach((e) => {
    expCatMap.set(e.category, (expCatMap.get(e.category) || 0) + (e.amountMinor || 0));
  });
  const topExpenseCategories = Array.from(expCatMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category, minor]) => ({ category, total: fromMinorUnits(minor, currency) }));

  const verifiedFacts = {
    currency,
    totalInvoices: invoices.length,
    totalCustomers: customers.length,
    totalCollectedRevenue: fromMinorUnits(totalCollectedMinor, currency),
    thisMonthRevenue: fromMinorUnits(thisMonthRevenueMinor, currency),
    lastMonthRevenue: fromMinorUnits(lastMonthRevenueMinor, currency),
    totalOutstanding: fromMinorUnits(totalOutstandingMinor, currency),
    overdueInvoiceCount: overdueInvoices.length,
    overdueInvoices: overdueInvoices.slice(0, 10).map((i) => ({
      invoiceNumber: i.invoiceNumber,
      clientName: i.billTo?.clientName,
      balanceDue: i.balanceDue,
      dueDate: i.dueDate,
    })),
    topDebtors,
    totalExpenses: fromMinorUnits(totalExpensesMinor, currency),
    topExpenseCategories,
    netCashProfit: fromMinorUnits(totalCollectedMinor - totalExpensesMinor, currency),
  };

  if (invoices.length === 0 && expenses.length === 0 && payments.length === 0) {
    return res.json({
      answer:
        "You do not have any invoices, expenses, or payments recorded in Credora yet. Create your first invoice or log an expense, and I will analyze your real financial numbers.",
      verifiedFacts,
      isAiGenerated: false,
      aiDisclaimer: "No financial records exist yet for this account.",
    });
  }

  const prompt = `
You are Credora Intelligence, a financial assistant for the authenticated user.
Answer the user's question using ONLY the verified database facts provided below.

Rules:
1. NEVER invent numbers, transactions, clients, or dates not in VERIFIED_FACTS.
2. Clearly separate **Calculated Facts** (exact numbers from VERIFIED_FACTS) from **AI Suggestions** (optional recommendations).
3. If the requested data is not available in VERIFIED_FACTS, state that clearly.
4. Keep the response concise, structured, and accurate.

VERIFIED_FACTS (Currency: ${currency}):
${JSON.stringify(verifiedFacts, null, 2)}

RECENT_INVOICES (max 15):
${JSON.stringify(
  activeInvoices.slice(0, 15).map((i) => ({
    invoiceNumber: i.invoiceNumber,
    client: i.billTo?.clientName,
    status: i.status,
    total: i.total,
    balanceDue: i.balanceDue,
    invoiceDate: i.invoiceDate,
    dueDate: i.dueDate,
  }))
)}

RECENT_EXPENSES (max 15):
${JSON.stringify(
  expenses.slice(0, 15).map((e) => ({
    merchant: e.merchant,
    category: e.category,
    amount: e.amount,
    date: e.expenseDate,
  }))
)}

USER QUESTION:
${String(question).slice(0, 1500)}
`;

  const answer = await aiProvider.generateAiText({
    prompt,
    systemPrompt:
      "You are an accurate business finance assistant. Ground every numerical claim strictly in the provided JSON facts.",
  });

  res.json({
    answer: answer.trim(),
    verifiedFacts,
    isAiGenerated: true,
    aiDisclaimer: "Figures in Calculated Facts come from your database; recommendations are AI-generated analysis.",
  });
});

// POST /api/ai/categorise-expense
exports.categoriseExpense = asyncHandler(async (req, res) => {
  const { description = "", merchant = "", amount = null, date = null } = req.body;
  if (!String(description).trim() && !String(merchant).trim()) {
    throw new AppError(400, "Provide an expense description or merchant name.", "MISSING_INPUT");
  }

  const prompt = `
Categorize this business expense into one of the exact categories:
${EXPENSE_CATEGORIES.join(", ")}.

Extract merchant name, amount, date (YYYY-MM-DD if known else null), and currency if present in the text.
Set "uncertain": true if the description is ambiguous or confidence < 0.75.

Input:
- Description: ${String(description).slice(0, 1000)}
- Merchant hint: ${String(merchant).slice(0, 200)}
- Amount hint: ${amount ?? "not provided"}
- Date hint: ${date ?? "not provided"}

Return ONLY valid JSON:
{
  "merchant": "string",
  "category": "one of [${EXPENSE_CATEGORIES.join(", ")}]",
  "confidence": number between 0 and 1,
  "uncertain": boolean,
  "reason": "short explanation",
  "extractedAmount": number or null,
  "extractedDate": "YYYY-MM-DD" or null,
  "currency": "3-letter code e.g. USD"
}
`;

  const suggestion = await aiProvider.generateAiJson({
    prompt,
    systemPrompt: "You categorize business expenses accurately. Output JSON only.",
    schema: aiExpenseCategoriseSchema,
  });

  res.json({
    suggestion,
    requiresConfirmation: true,
  });
});

// POST /api/ai/generate-reminder
exports.generateReminderEmail = asyncHandler(async (req, res) => {
  const { invoiceId, tone = "polite" } = req.body;
  if (!invoiceId) {
    throw new AppError(400, "Invoice ID is required.", "MISSING_INVOICE_ID");
  }

  // Strictly verify ownership
  const invoice = await Invoice.findOne({
    _id: invoiceId,
    user: req.user._id,
  }).lean();

  if (!invoice) {
    throw new AppError(404, "Invoice not found.", "INVOICE_NOT_FOUND");
  }

  const allowedTones = new Set(["polite", "friendly", "firm", "urgent"]);
  const safeTone = allowedTones.has(tone) ? tone : "polite";

  const prompt = `
Write a ${safeTone} payment reminder email for an invoice.
Details:
- Business Name: ${invoice.billFrom?.businessName || req.user.name}
- Client Name: ${invoice.billTo?.clientName || "Client"}
- Invoice Number: ${invoice.invoiceNumber}
- Total Amount: ${invoice.currency} ${Number(invoice.total || 0).toFixed(2)}
- Balance Due: ${invoice.currency} ${Number(invoice.balanceDue ?? invoice.total ?? 0).toFixed(2)}
- Due Date: ${invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString("en-US") : "Upon receipt"}
- Status: ${invoice.status}

Start with "Subject: ..." on the first line, followed by a blank line, then the email body. Keep it professional and concise.
`;

  const reminderText = await aiProvider.generateAiText({
    prompt,
    systemPrompt: "You draft clear, professional B2B payment reminder emails.",
  });

  const lines = reminderText.trim().split("\n");
  let subject = `Payment Reminder: Invoice ${invoice.invoiceNumber}`;
  let body = reminderText.trim();
  if (lines[0].toLowerCase().startsWith("subject:")) {
    subject = lines[0].replace(/^subject:\s*/i, "").trim();
    body = lines.slice(1).join("\n").trim();
  }

  res.json({
    reminderText: reminderText.trim(),
    subject,
    body,
    to: invoice.billTo?.email || "",
    invoiceNumber: invoice.invoiceNumber,
    clientName: invoice.billTo?.clientName || "",
    requiresApproval: true,
  });
});

// POST /api/ai/send-reminder
exports.sendReminderEmail = asyncHandler(async (req, res) => {
  const { invoiceId, to, subject, body } = req.body;
  if (!invoiceId || !subject || !body) {
    throw new AppError(400, "invoiceId, subject, and body are required.", "MISSING_FIELDS");
  }

  const invoice = await Invoice.findOne({
    _id: invoiceId,
    user: req.user._id,
  });
  if (!invoice) {
    throw new AppError(404, "Invoice not found.", "INVOICE_NOT_FOUND");
  }

  const recipient = (to || invoice.billTo?.email || "").trim();
  if (!recipient) {
    throw new AppError(400, "Customer email address is required.", "MISSING_RECIPIENT");
  }

  const status = getServiceStatus();
  if (!status.email.configured) {
    throw new AppError(
      503,
      "Cannot send email because RESEND_API_KEY is not configured. Copy the draft manually or configure Resend in backend/.env.",
      "EMAIL_NOT_CONFIGURED"
    );
  }

  const emailRes = await sendEmail({
    to: recipient,
    subject,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111827;white-space:pre-line;">${body}</div>`,
    text: body,
  });

  if (!emailRes.sent) {
    throw new AppError(502, emailRes.reason || "Failed to send reminder email.", "EMAIL_SEND_FAILED");
  }

  await recordAuditLog({
    userId: req.user._id,
    action: "REMINDER_EMAIL_SENT",
    entityType: "Invoice",
    entityId: invoice._id,
    details: { to: recipient, subject },
  });

  res.json({ message: `Payment reminder sent to ${recipient}.` });
});

// POST /api/ai/extract-document
exports.extractDocument = asyncHandler(async (req, res) => {
  const rawText = req.body?.text || "";
  const file = req.file;

  if (!file && !String(rawText).trim()) {
    throw new AppError(
      400,
      "Upload a receipt/invoice file (JPEG, PNG, WebP, PDF) or paste receipt text.",
      "MISSING_DOCUMENT"
    );
  }

  const prompt = `
Extract structured financial fields from the provided receipt or vendor invoice.
Return ONLY valid JSON:
{
  "vendor": "string",
  "date": "YYYY-MM-DD or null",
  "total": number,
  "tax": number,
  "currency": "3-letter ISO code e.g. USD",
  "suggestedCategory": "one of [${EXPENSE_CATEGORIES.join(", ")}]",
  "uncertainFields": ["list any field names you are unsure about"],
  "lineItems": [
    { "name": "string", "quantity": number, "unitPrice": number }
  ]
}
${rawText ? `\nDocument Text:\n${String(rawText).slice(0, 8000)}` : ""}
`;

  const filePart = file
    ? {
        inlineData: {
          data: file.buffer.toString("base64"),
          mimeType: file.mimetype,
        },
      }
    : null;

  const extracted = await aiProvider.generateAiJson({
    prompt,
    systemPrompt: "You extract receipt and invoice line items accurately. Flag uncertain fields rather than guessing.",
    filePart,
    schema: aiDocumentExtractionSchema,
  });

  await createNotification({
    userId: req.user._id,
    type: "ai_extraction",
    title: "AI document extraction ready",
    message: `Extracted data from ${extracted.vendor} (${extracted.currency} ${extracted.total}). Please review and confirm.`,
    link: "/intelligence",
    userPreferences: req.user.notificationPreferences,
  });

  res.json({
    extracted,
    requiresConfirmation: true,
  });
});

// POST /api/ai/financial-insights (and GET /api/ai/dashboard-summary)
exports.getFinancialInsights = asyncHandler(async (req, res) => {
  const [invoices, expenses, payments] = await Promise.all([
    Invoice.find({ user: req.user._id }).sort({ invoiceDate: -1 }).lean(),
    Expense.find({ user: req.user._id }).sort({ expenseDate: -1 }).lean(),
    Payment.find({ user: req.user._id, type: "payment", status: "completed" }).lean(),
  ]);

  if (invoices.length === 0 && expenses.length === 0) {
    return res.json({
      insights: [
        {
          title: "Ready for your first records",
          category: "Onboarding",
          summary: "No invoices or expenses have been recorded yet.",
          recommendation: "Create your first invoice or log a business expense to unlock AI cash-flow analysis.",
        },
      ],
      isAiGenerated: false,
      label: "Empty account state",
    });
  }

  const activeInvoices = invoices.filter((i) => i.status !== "Cancelled");
  const paidMinor = payments.reduce((s, p) => s + (p.amountMinor || 0), 0);
  const outstandingMinor = activeInvoices
    .filter((i) => !["Paid", "Draft"].includes(i.status))
    .reduce((s, i) => s + (i.balanceDueMinor || 0), 0);
  const overdueList = activeInvoices.filter((i) => i.status === "Overdue");
  const expensesMinor = expenses.reduce((s, e) => s + (e.amountMinor || 0), 0);

  const summary = {
    totalInvoices: activeInvoices.length,
    overdueCount: overdueList.length,
    overdueAmount: fromMinorUnits(overdueList.reduce((s, i) => s + (i.balanceDueMinor || 0), 0)),
    collectedRevenue: fromMinorUnits(paidMinor),
    outstandingBalance: fromMinorUnits(outstandingMinor),
    totalExpenses: fromMinorUnits(expensesMinor),
    netCashFlow: fromMinorUnits(paidMinor - expensesMinor),
    recentExpenses: expenses.slice(0, 10).map((e) => ({
      merchant: e.merchant,
      category: e.category,
      amount: e.amount,
      date: e.expenseDate,
    })),
    recentInvoices: activeInvoices.slice(0, 10).map((i) => ({
      number: i.invoiceNumber,
      client: i.billTo?.clientName,
      status: i.status,
      total: i.total,
      balanceDue: i.balanceDue,
      dueDate: i.dueDate,
    })),
  };

  const prompt = `
Analyze the business's real financial summary and generate 3 to 4 concise, practical observations covering revenue trends, expense patterns, overdue risks, and cash flow.
Do NOT present projections as guaranteed outcomes. Ground every number in the summary.

DATA_SUMMARY:
${JSON.stringify(summary, null, 2)}

Return ONLY valid JSON:
{
  "insights": [
    {
      "title": "short headline",
      "category": "Revenue | Expenses | Risk | Cash Flow",
      "summary": "data-grounded observation",
      "recommendation": "clear optional next step"
    }
  ]
}
`;

  const result = await aiProvider.generateAiJson({
    prompt,
    systemPrompt: "You are a cautious, data-grounded financial analyst. Never fabricate metrics.",
    schema: aiInsightsSchema,
  });

  res.json({
    insights: result.insights,
    isAiGenerated: true,
    label: "AI-Generated Analysis",
  });
});
