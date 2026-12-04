const Notification = require("../models/Notification");
const AuditLog = require("../models/AuditLog");

const createNotification = async ({
  userId,
  type = "account",
  title,
  message,
  link = "",
  metadata = {},
  userPreferences = null,
}) => {
  try {
    const prefMap = {
      invoice_created: "invoiceCreated",
      invoice_sent: "invoiceSent",
      payment_recorded: "paymentRecorded",
      invoice_overdue: "invoiceOverdue",
      expense_added: "expenseAdded",
      ai_extraction: "aiExtraction",
    };

    const prefKey = prefMap[type];
    if (
      userPreferences &&
      prefKey &&
      userPreferences[prefKey] === false
    ) {
      return null;
    }

    return await Notification.create({
      user: userId,
      type,
      title,
      message,
      link,
      metadata,
    });
  } catch (err) {
    if (process.env.NODE_ENV !== "test") {
      console.error("[Notification Error]", err.message);
    }
    return null;
  }
};

const recordAuditLog = async ({
  userId,
  action,
  entityType,
  entityId = "",
  details = {},
}) => {
  try {
    return await AuditLog.create({
      user: userId,
      action,
      entityType,
      entityId: String(entityId || ""),
      details,
    });
  } catch (err) {
    if (process.env.NODE_ENV !== "test") {
      console.error("[AuditLog Error]", err.message);
    }
    return null;
  }
};

module.exports = {
  createNotification,
  recordAuditLog,
};
