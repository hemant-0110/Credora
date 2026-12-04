const express = require("express");
const {
  getOverviewReport,
  getRevenueReport,
  getExpenseReport,
  getProfitLossReport,
  getDetailedReports,
  exportReport,
} = require("../controllers/reportController");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/overview", getOverviewReport);
router.get("/revenue", getRevenueReport);
router.get("/expenses", getExpenseReport);
router.get("/profit-loss", getProfitLossReport);
router.get("/detailed", getDetailedReports);
router.get("/export", exportReport);

module.exports = router;
