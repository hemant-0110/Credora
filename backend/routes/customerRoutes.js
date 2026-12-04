const express = require("express");
const {
  getCustomers,
  createCustomer,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
} = require("../controllers/customerController");
const { protect } = require("../middlewares/authMiddleware");
const { validate } = require("../middlewares/validate");
const { customerSchema } = require("../validators/schemas");

const router = express.Router();

router.use(protect);

router
  .route("/")
  .get(getCustomers)
  .post(validate(customerSchema), createCustomer);

router
  .route("/:id")
  .get(getCustomerById)
  .put(validate(customerSchema.partial()), updateCustomer)
  .delete(deleteCustomer);

module.exports = router;
