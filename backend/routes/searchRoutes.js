const express = require("express");
const { globalSearch } = require("../controllers/searchController");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);
router.get("/", globalSearch);

module.exports = router;
