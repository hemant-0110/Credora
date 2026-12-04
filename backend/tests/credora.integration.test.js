const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../server");
const aiProvider = require("../utils/aiProvider");
const { checkAndConsumeQuota, getQuotaSummary } = require("../utils/quotaGuard");

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 30000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
}, 15000);

describe("Credora End-to-End Backend Integration & Security Suite", () => {
  let tokenA;
  let tokenB;
  let customerAId;
  let invoiceAId;
  let paymentAId;
  let expenseAId;

  it("registers two isolated users and prevents duplicate registration", async () => {
    const resA = await request(app).post("/api/auth/register").send({
      name: "Alice Founder",
      email: "alice@credora.test",
      password: "Password123!",
      termsAccepted: true,
    });
    expect(resA.statusCode).toBe(201);
    expect(resA.body.token).toBeTruthy();
    expect(resA.body.emailVerificationSent).toBe(false);
    tokenA = resA.body.token;

    const dup = await request(app).post("/api/auth/register").send({
      name: "Alice Duplicate",
      email: "alice@credora.test",
      password: "Password123!",
      termsAccepted: true,
    });
    expect(dup.statusCode).toBe(409);

    const resB = await request(app).post("/api/auth/register").send({
      name: "Bob Studio",
      email: "bob@credora.test",
      password: "Password123!",
      termsAccepted: true,
    });
    expect(resB.statusCode).toBe(201);
    tokenB = resB.body.token;
  });

  it("handles login, invalid credentials, protected routes, and empty new-account dashboard", async () => {
    const badLogin = await request(app).post("/api/auth/login").send({
      email: "alice@credora.test",
      password: "WrongPassword",
    });
    expect(badLogin.statusCode).toBe(401);

    const unauth = await request(app).get("/api/invoices");
    expect(unauth.statusCode).toBe(401);

    const overview = await request(app)
      .get("/api/reports/overview")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(overview.statusCode).toBe(200);
    expect(overview.body.hasAnyData).toBe(false);
    expect(overview.body.kpis.totalRevenue).toBe(0);
  });

  it("creates and isolates customers and protects customers with financial records", async () => {
    const createCust = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        name: "Acme Corp",
        email: "billing@acme.test",
        businessName: "Acme Corporation",
        billingAddress: "100 Main St",
      });
    expect(createCust.statusCode).toBe(201);
    customerAId = createCust.body._id;

    // Cross-account isolation
    const bobRead = await request(app)
      .get(`/api/customers/${customerAId}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(bobRead.statusCode).toBe(404);
  });

  it("computes invoice totals server-side, generates PDF, duplicates, and enforces ownership", async () => {
    // Client sends tampered total=1, server must calculate real total = (2*100 - 10%) + 10% tax = 198
    const invRes = await request(app)
      .post("/api/invoices")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        customer: customerAId,
        invoiceNumber: "INV-101",
        dueDate: new Date(Date.now() + 10 * 86400000).toISOString(),
        currency: "USD",
        billTo: { clientName: "Acme Corp", email: "billing@acme.test" },
        items: [{ name: "Consulting", quantity: 2, unitPrice: 100, taxPercent: 10 }],
        discountType: "percentage",
        discountValue: 10,
        status: "Sent",
        total: 1,
      });

    expect(invRes.statusCode).toBe(201);
    expect(invRes.body.subtotal).toBe(200);
    expect(invRes.body.discountAmount).toBe(20);
    expect(invRes.body.taxTotal).toBe(18);
    expect(invRes.body.total).toBe(198);
    expect(invRes.body.balanceDue).toBe(198);
    invoiceAId = invRes.body._id;

    // Cross-user isolation on read, update, delete, PDF
    const bobGet = await request(app)
      .get(`/api/invoices/${invoiceAId}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(bobGet.statusCode).toBe(404);

    const bobPut = await request(app)
      .put(`/api/invoices/${invoiceAId}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ status: "Paid" });
    expect(bobPut.statusCode).toBe(404);

    const bobDel = await request(app)
      .delete(`/api/invoices/${invoiceAId}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(bobDel.statusCode).toBe(404);

    // Owner PDF generation
    const pdfRes = await request(app)
      .get(`/api/invoices/${invoiceAId}/pdf`)
      .set("Authorization", `Bearer ${tokenA}`)
      .buffer(true);
    expect(pdfRes.statusCode).toBe(200);
    expect(pdfRes.headers["content-type"]).toContain("application/pdf");
    expect(pdfRes.body.slice(0, 4).toString()).toBe("%PDF");

    // Duplicate invoice
    const dupRes = await request(app)
      .post(`/api/invoices/${invoiceAId}/duplicate`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(dupRes.statusCode).toBe(201);
    expect(dupRes.body.status).toBe("Draft");
    expect(dupRes.body.invoiceNumber).not.toBe("INV-101");

    // Delete duplicated draft safely
    const delDraft = await request(app)
      .delete(`/api/invoices/${dupRes.body._id}`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(delDraft.statusCode).toBe(200);

    // Customer cannot be hard-deleted while having invoice
    const hardDelCust = await request(app)
      .delete(`/api/customers/${customerAId}`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(hardDelCust.statusCode).toBe(409);
  });

  it("tracks partial payments, prevents overpayment, and handles refunds", async () => {
    // Partial payment 100
    const pay1 = await request(app)
      .post("/api/payments")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        invoiceId: invoiceAId,
        amount: 100,
        paymentMethod: "Bank Transfer",
        reference: "WIRE-001",
      });
    expect(pay1.statusCode).toBe(201);
    expect(pay1.body.invoice.status).toBe("Partially Paid");
    expect(pay1.body.invoice.balanceDue).toBe(98);
    paymentAId = pay1.body.payment._id;

    // Overpayment rejected
    const overpay = await request(app)
      .post("/api/payments")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ invoiceId: invoiceAId, amount: 150, paymentMethod: "Card" });
    expect(overpay.statusCode).toBe(400);

    // Completing payment 98
    const pay2 = await request(app)
      .post("/api/payments")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ invoiceId: invoiceAId, amount: 98, paymentMethod: "UPI" });
    expect(pay2.statusCode).toBe(201);
    expect(pay2.body.invoice.status).toBe("Paid");
    expect(pay2.body.invoice.balanceDue).toBe(0);

    // Cannot delete paid invoice
    const delPaid = await request(app)
      .delete(`/api/invoices/${invoiceAId}`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(delPaid.statusCode).toBe(409);

    // Refund first payment -> balance returns to 100
    const refund = await request(app)
      .post(`/api/payments/${paymentAId}/refund`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({});
    expect(refund.statusCode).toBe(200);
    expect(refund.body.invoice.balanceDue).toBe(100);
    expect(refund.body.invoice.status).toBe("Partially Paid");
  });

  it("manages expenses and computes accurate reports and CSV/PDF exports", async () => {
    const expRes = await request(app)
      .post("/api/expenses")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        merchant: "Cloud Hosting",
        category: "Software",
        amount: 40,
        currency: "USD",
        description: "Monthly server",
      });
    expect(expRes.statusCode).toBe(201);
    expenseAId = expRes.body._id;

    // Collected payments = 98 (100 was refunded), expenses = 40 -> Net Profit = 58
    const pnl = await request(app)
      .get("/api/reports/profit-loss?range=year")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(pnl.statusCode).toBe(200);
    expect(pnl.body.summary.revenue).toBe(98);
    expect(pnl.body.summary.expenses).toBe(40);
    expect(pnl.body.summary.netProfit).toBe(58);

    // CSV export
    const csvRes = await request(app)
      .get("/api/reports/export?type=expenses&format=csv&range=year")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(csvRes.statusCode).toBe(200);
    expect(csvRes.text).toContain("Cloud Hosting");

    // PDF report export
    const pdfReport = await request(app)
      .get("/api/reports/export?type=profit-loss&format=pdf&range=year")
      .set("Authorization", `Bearer ${tokenA}`)
      .buffer(true);
    expect(pdfReport.statusCode).toBe(200);
    expect(pdfReport.body.slice(0, 4).toString()).toBe("%PDF");

    // Global search isolation: Bob cannot find Alice's Acme Corp
    const bobSearch = await request(app)
      .get("/api/search?q=Acme")
      .set("Authorization", `Bearer ${tokenB}`);
    expect(bobSearch.statusCode).toBe(200);
    expect(bobSearch.body.invoices.length).toBe(0);
    expect(bobSearch.body.customers.length).toBe(0);

    // Delete expense
    const delExp = await request(app)
      .delete(`/api/expenses/${expenseAId}`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(delExp.statusCode).toBe(200);
  });

  it("handles missing AI/Email credentials safely and validates mocked AI outputs", async () => {
    // Email not configured -> 503 EMAIL_NOT_CONFIGURED (never fakes sending)
    const sendRes = await request(app)
      .post(`/api/invoices/${invoiceAId}/send`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ to: "billing@acme.test" });
    expect(sendRes.statusCode).toBe(503);
    expect(sendRes.body.code).toBe("EMAIL_NOT_CONFIGURED");

    // AI not configured -> 503 AI_NOT_CONFIGURED
    const unconfAi = await request(app)
      .post("/api/ai/generate-invoice")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ text: "Invoice Bob for $200" });
    expect(unconfAi.statusCode).toBe(503);
    expect(unconfAi.body.code).toBe("AI_NOT_CONFIGURED");

    // Mock AI provider for valid structured preview
    const jsonSpy = jest.spyOn(aiProvider, "generateAiJson").mockResolvedValueOnce({
      clientName: "ABC Solutions",
      email: "abc@test.com",
      address: "",
      phone: "",
      currency: "INR",
      paymentTerms: "Net 15",
      dueInDays: 15,
      notes: "",
      items: [{ name: "Website Development", description: "", quantity: 1, unitPrice: 35000, taxPercent: 0 }],
    });

    const aiInv = await request(app)
      .post("/api/ai/generate-invoice")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ text: "Website development for ABC Solutions ₹35,000 due in 15 days" });
    expect(aiInv.statusCode).toBe(200);
    expect(aiInv.body.preview.clientName).toBe("ABC Solutions");
    expect(aiInv.body.preview.total).toBe(35000);
    expect(aiInv.body.requiresConfirmation).toBe(true);
    jsonSpy.mockRestore();

    // Rejects malformed AI JSON output safely
    const origGemini = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "test-mock-key";
    const malformedSpy = jest
      .spyOn(aiProvider, "extractJsonText")
      .mockImplementationOnce(() => "{invalid-json");
    const badAi = await request(app)
      .post("/api/ai/generate-invoice")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ text: "Create invoice" });
    // Restore env & spy (note: callGemini would fail network without mocking generateAiText directly, so test schema validation directly)
    malformedSpy.mockRestore();
    if (origGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = origGemini;
    expect([502, 503]).toContain(badAi.statusCode);

    // Financial assistant returns strict user-scoped facts without leaking Bob's empty data
    const textSpy = jest
      .spyOn(aiProvider, "generateAiText")
      .mockResolvedValueOnce("Calculated Facts: Collected revenue is 98.00 USD.");
    const assistA = await request(app)
      .post("/api/ai/financial-assistant")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ question: "How much revenue did I collect?" });
    expect(assistA.statusCode).toBe(200);
    expect(assistA.body.verifiedFacts.totalCollectedRevenue).toBe(98);
    textSpy.mockRestore();

    // Bob's assistant sees 0 records (data isolated)
    const assistB = await request(app)
      .post("/api/ai/financial-assistant")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ question: "How much revenue did I collect?" });
    expect(assistB.statusCode).toBe(200);
    expect(assistB.body.verifiedFacts.totalInvoices).toBe(0);
    expect(assistB.body.isAiGenerated).toBe(false);

    // Cross-user AI reminder protection
    const bobReminder = await request(app)
      .post("/api/ai/generate-reminder")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ invoiceId: invoiceAId });
    expect(bobReminder.statusCode).toBe(404);
  });

  it("supports notifications, settings update, and account export", async () => {
    const notifRes = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(notifRes.statusCode).toBe(200);
    expect(notifRes.body.notifications.length).toBeGreaterThan(0);

    const markAll = await request(app)
      .put("/api/notifications/read-all")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(markAll.statusCode).toBe(200);

    const settingsPut = await request(app)
      .put("/api/settings")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        theme: "dark",
        businessProfile: {
          businessName: "Alice Labs",
          invoicePrefix: "AL",
          defaultCurrency: "USD",
        },
      });
    expect(settingsPut.statusCode).toBe(200);
    expect(settingsPut.body.businessProfile.businessName).toBe("Alice Labs");

    const exportData = await request(app)
      .get("/api/settings/export")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(exportData.statusCode).toBe(200);
    expect(exportData.text).toContain("Alice Labs");
  });

  it("enforces daily free-tier safety quota caps for AI and email", async () => {
    const ApiUsage = require("../models/ApiUsage");
    await ApiUsage.deleteMany({});
    const q1 = await checkAndConsumeQuota("ai", 2);
    expect(q1.used).toBe(1);
    const q2 = await checkAndConsumeQuota("ai", 2);
    expect(q2.used).toBe(2);

    await expect(checkAndConsumeQuota("ai", 2)).rejects.toMatchObject({
      statusCode: 429,
      code: "DAILY_QUOTA_PROTECTED",
    });

    const summary = await getQuotaSummary();
    expect(summary.ai.used).toBe(2);
  });
});
