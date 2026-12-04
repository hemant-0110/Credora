const express = require("express");
const {
  getAiStatus,
  generateInvoiceFromText,
  financialAssistant,
  categoriseExpense,
  generateReminderEmail,
  sendReminderEmail,
  extractDocument,
  getFinancialInsights,
} = require("../controllers/aiController");
const { protect } = require("../middlewares/authMiddleware");
const { aiLimiter, emailLimiter } = require("../middlewares/rateLimiters");
const { uploadMiddleware } = require("../utils/storage");

const router = express.Router();

router.use(protect);

router.get("/status", getAiStatus);
router.post("/generate-invoice", aiLimiter, generateInvoiceFromText);
router.post("/parse-text", aiLimiter, generateInvoiceFromText);
router.post("/financial-assistant", aiLimiter, financialAssistant);
router.post("/categorise-expense", aiLimiter, categoriseExpense);
router.post("/generate-reminder", aiLimiter, generateReminderEmail);
router.post("/send-reminder", emailLimiter, sendReminderEmail);
router.post("/extract-document", aiLimiter, uploadMiddleware.single("document"), extractDocument);
router.post("/financial-insights", aiLimiter, getFinancialInsights);
router.get("/dashboard-summary", aiLimiter, getFinancialInsights);

module.exports = router;
