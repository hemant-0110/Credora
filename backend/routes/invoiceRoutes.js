const express = require("express");
const {
  createInvoice,
  getInvoices,
  getNextInvoiceNumber,
  getInvoiceById,
  updateInvoice,
  deleteInvoice,
  duplicateInvoice,
  sendInvoiceEmail,
  downloadInvoicePdf,
} = require("../controllers/invoiceController");
const { protect } = require("../middlewares/authMiddleware");
const { emailLimiter } = require("../middlewares/rateLimiters");
const { validate } = require("../middlewares/validate");
const {
  invoiceCreateSchema,
  invoiceUpdateSchema,
} = require("../validators/schemas");

const router = express.Router();

router.use(protect);

router.get("/next-number", getNextInvoiceNumber);

router
  .route("/")
  .post(validate(invoiceCreateSchema), createInvoice)
  .get(getInvoices);

router
  .route("/:id")
  .get(getInvoiceById)
  .put(validate(invoiceUpdateSchema), updateInvoice)
  .delete(deleteInvoice);

router.post("/:id/duplicate", duplicateInvoice);
router.post("/:id/send", emailLimiter, sendInvoiceEmail);
router.get("/:id/pdf", downloadInvoicePdf);

module.exports = router;
