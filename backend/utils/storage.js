const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");
const { getEnv } = require("../config/env");
const { AppError } = require("./errors");

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new AppError(
          400,
          "Unsupported file type. Allowed formats: JPEG, PNG, WebP, and PDF.",
          "UNSUPPORTED_FILE_TYPE"
        )
      );
    }
    cb(null, true);
  },
});

const isCloudinaryConfigured = () => {
  const { cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret } = getEnv();
  return Boolean(cloudinaryCloudName && cloudinaryApiKey && cloudinaryApiSecret);
};

const getExtFromMime = (mimetype) => {
  switch (mimetype) {
    case "image/jpeg":
      return ".jpg";
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    case "application/pdf":
      return ".pdf";
    default:
      return "";
  }
};

const storeUploadedFile = async (file, userId, folder = "general") => {
  if (!file) return null;

  if (isCloudinaryConfigured()) {
    const { cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret } = getEnv();
    cloudinary.config({
      cloud_name: cloudinaryCloudName,
      api_key: cloudinaryApiKey,
      api_secret: cloudinaryApiSecret,
    });

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `credora/${folder}/${String(userId)}`,
          resource_type: file.mimetype === "application/pdf" ? "raw" : "image",
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(file.buffer);
    });

    return {
      url: uploadResult.secure_url,
      originalName: file.originalname,
      storage: "cloudinary",
    };
  }

  // Local fallback inside backend/uploads/<folder>/<userId>/
  const uploadsRoot = path.join(__dirname, "..", "uploads", folder, String(userId));
  await fs.promises.mkdir(uploadsRoot, { recursive: true });
  const ext = getExtFromMime(file.mimetype);
  const filename = `${crypto.randomBytes(16).toString("hex")}${ext}`;
  const fullPath = path.join(uploadsRoot, filename);
  await fs.promises.writeFile(fullPath, file.buffer);

  return {
    url: `/uploads/${folder}/${String(userId)}/${filename}`,
    originalName: file.originalname,
    storage: "local",
  };
};

module.exports = {
  uploadMiddleware,
  storeUploadedFile,
  isCloudinaryConfigured,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
};
