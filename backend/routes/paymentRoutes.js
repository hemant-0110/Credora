const express = require("express");
const {
  getPayments,
  createPayment,
  getPaymentById,
  refundPayment,
} = require("../controllers/paymentController");
const { protect } = require("../middlewares/authMiddleware");
const { validate } = require("../middlewares/validate");
const { paymentCreateSchema } = require("../validators/schemas");

const router = express.Router();

router.use(protect);

router
  .route("/")
  .get(getPayments)
  .post(validate(paymentCreateSchema), createPayment);

router.get("/:id", getPaymentById);
router.post("/:id/refund", refundPayment);

module.exports = router;
