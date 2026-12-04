const express = require("express");
const {
  getSettings,
  updateSettings,
  uploadBusinessLogo,
  exportAccountData,
  deleteAccount,
} = require("../controllers/settingsController");
const { protect } = require("../middlewares/authMiddleware");
const { validate } = require("../middlewares/validate");
const { uploadMiddleware } = require("../utils/storage");
const { settingsUpdateSchema } = require("../validators/schemas");

const router = express.Router();

router.use(protect);

router
  .route("/")
  .get(getSettings)
  .put(validate(settingsUpdateSchema), updateSettings);

router.post("/logo", uploadMiddleware.single("logo"), uploadBusinessLogo);
router.get("/export", exportAccountData);
router.delete("/account", deleteAccount);

module.exports = router;
