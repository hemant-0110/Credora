const User = require("../models/User");
const { verifyAccessToken } = require("../utils/tokens");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Not authorized, no access token provided.",
        code: "UNAUTHORIZED",
      });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({
        message: "Not authorized, invalid authorization header.",
        code: "UNAUTHORIZED",
      });
    }

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "Not authorized, account no longer exists.",
        code: "UNAUTHORIZED",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Not authorized, token is invalid or expired.",
      code: "TOKEN_INVALID",
    });
  }
};

module.exports = { protect };
