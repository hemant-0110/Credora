const express = require("express");
const {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} = require("../controllers/expenseController");
const { protect } = require("../middlewares/authMiddleware");
const { validate } = require("../middlewares/validate");
const { uploadMiddleware } = require("../utils/storage");
const { expenseSchema } = require("../validators/schemas");

const router = express.Router();

router.use(protect);

router
  .route("/")
  .get(getExpenses)
  .post(uploadMiddleware.single("receipt"), validate(expenseSchema), createExpense);

router
  .route("/:id")
  .put(uploadMiddleware.single("receipt"), validate(expenseSchema.partial()), updateExpense)
  .delete(deleteExpense);

module.exports = router;
