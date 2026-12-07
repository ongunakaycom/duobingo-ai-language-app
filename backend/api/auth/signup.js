const connectDB = require("../_lib/database")
const User = require("../../models/User");
const allowCors = require("../_utils/cors");
const { registerUser } = require("../../services/auth/registration");
const { sendAuthError } = require("./_errors");

const handler = async (req, res) => {
  console.log("📥 Incoming signup request:", req.method);

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { email, password } = req.body || {};

  try {
    await connectDB();

    const { user } = await registerUser({
      email,
      password,
      UserModel: User,
    });

    return res.status(201).json({
      code: "EMAIL_VERIFICATION_PENDING",
      message:
        "Account created. Check your inbox and verify your email before signing in.",
      requiresEmailVerification: true,
      email: user.email,
      user: {
        id: user._id,
        email: user.email,
        isEmailVerified: false,
      },
    });
  } catch (err) {
    return sendAuthError(res, err, "Signup failed. Please try again.");
  }
};

module.exports = allowCors(handler);
