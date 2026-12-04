const mongoose = require("mongoose");
const { getEnv } = require("./env");

const connectDB = async (uriOverride) => {
  const { mongoUri } = getEnv();
  const uri = uriOverride || mongoUri;

  if (!uri) {
    throw new Error("Database connection string (MONGODB_URI) is missing.");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  await mongoose.connect(uri);
  return mongoose.connection;
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

module.exports = {
  connectDB,
  disconnectDB,
};
