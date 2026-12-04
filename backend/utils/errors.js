class AppError extends Error {
  constructor(statusCode, message, code = "APP_ERROR", details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let code = err.code || "INTERNAL_ERROR";
  let details = err.details || undefined;

  // Zod validation error
  if (err.name === "ZodError") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = err.issues?.[0]?.message || "Validation failed";
    details = err.issues?.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    message = messages[0] || "Invalid data submitted";
    details = messages;
  }

  // Mongoose bad ObjectId
  if (err.name === "CastError") {
    statusCode = 400;
    code = "INVALID_ID";
    message = `Invalid ${err.path || "identifier"} format`;
  }

  // MongoDB duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    code = "DUPLICATE_RESOURCE";
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldName = fields.filter((f) => f !== "user").join(", ") || "record";
    message = `A record with this ${fieldName} already exists.`;
  }

  // Multer upload error
  if (err.name === "MulterError") {
    statusCode = 400;
    code = "UPLOAD_ERROR";
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File size exceeds the 5MB limit."
        : err.message;
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== "test") {
    console.error("[Credora API Error]", err);
  }

  res.status(statusCode).json({
    message,
    code,
    ...(details ? { details } : {}),
  });
};

module.exports = {
  AppError,
  asyncHandler,
  errorHandler,
};
