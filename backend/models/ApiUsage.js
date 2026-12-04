const mongoose = require("mongoose");

const apiUsageSchema = new mongoose.Schema(
  {
    service: {
      type: String,
      enum: ["ai", "email"],
      required: true,
    },
    dateKey: {
      type: String, // YYYY-MM-DD (UTC)
      required: true,
    },
    count: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

apiUsageSchema.index({ service: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model("ApiUsage", apiUsageSchema);
