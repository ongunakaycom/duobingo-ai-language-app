const connectDB = require("../_lib/database");
const User = require("../../models/User");
const allowCors = require("../_utils/cors");
const { resendVerificationEmail } = require("../../services/auth/resendVerification");
const { sendAuthError } = require("./_errors");

const handler = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { email } = req.body || {};

  try {
    await connectDB();

    const result = await resendVerificationEmail({ email, UserModel: User });

    if (result.status === "already_verified") {
      return res.status(200).json({
        code: "EMAIL_ALREADY_VERIFIED",
        message: "This email address is already verified. You can sign in.",
        email: result.user.email,
      });
    }

    // Unknown addresses deliberately receive the same response as a sent
    // email so the endpoint cannot be used to enumerate accounts.
    return res.status(200).json({
      code: "VERIFICATION_EMAIL_SENT",
      message:
        "If an unverified account exists for this address, a new verification email has been sent.",
      email: String(email || "").trim().toLowerCase(),
    });
  } catch (err) {
    return sendAuthError(res, err, "Could not resend the verification email. Please try again.");
  }
};

module.exports = allowCors(handler);
