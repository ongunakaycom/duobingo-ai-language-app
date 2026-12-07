const connectDB = require("../_lib/database");
const User = require("../../models/User");
const allowCors = require("../_utils/cors");
const { verifyEmailToken } = require("../../services/auth/verifyEmail");
const { sendAuthError } = require("./_errors");

const handler = async (req, res) => {
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const token =
    (req.method === "GET" ? req.query?.token : req.body?.token) ||
    req.query?.token ||
    req.body?.token;

  try {
    await connectDB();

    const user = await verifyEmailToken({ token, UserModel: User });

    return res.status(200).json({
      code: "EMAIL_VERIFIED",
      message: "Your email is verified. You can sign in now.",
      user: {
        id: user._id,
        email: user.email,
        isEmailVerified: true,
      },
    });
  } catch (err) {
    return sendAuthError(res, err, "Email verification failed. Please try again.");
  }
};

module.exports = allowCors(handler);
