const connectDB = require("../_lib/database");
const jwt = require("jsonwebtoken");
const User = require("../../models/User");
const allowCors = require("../_utils/cors");
const { authenticateUser } = require("../../services/auth/login");
const { sendAuthError } = require("./_errors");

const handler = async (req, res) => {
  console.log("📥 Incoming login request:", req.method);

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { email, password } = req.body || {};

  try {
    await connectDB();

    const user = await authenticateUser({ email, password, UserModel: User });

    const token = jwt.sign(
      { userId: user._id, email: user.email, emailVerified: true },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        email: user.email,
        isEmailVerified: true,
      },
    });
  } catch (err) {
    return sendAuthError(res, err, "Login failed. Please try again.");
  }
};

module.exports = allowCors(handler);
