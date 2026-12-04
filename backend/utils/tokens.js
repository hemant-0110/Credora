const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { getEnv } = require("../config/env");

const signAccessToken = (userId) => {
  const { jwtAccessSecret, accessTokenTtl } = getEnv();
  return jwt.sign({ id: String(userId) }, jwtAccessSecret, {
    expiresIn: accessTokenTtl,
  });
};

const verifyAccessToken = (token) => {
  const { jwtAccessSecret } = getEnv();
  return jwt.verify(token, jwtAccessSecret);
};

const generateOpaqueToken = (bytes = 32) => {
  return crypto.randomBytes(bytes).toString("hex");
};

const hashOpaqueToken = (token) => {
  const { jwtRefreshPepper } = getEnv();
  return crypto
    .createHmac("sha256", jwtRefreshPepper)
    .update(String(token))
    .digest("hex");
};

module.exports = {
  signAccessToken,
  verifyAccessToken,
  generateOpaqueToken,
  hashOpaqueToken,
};
