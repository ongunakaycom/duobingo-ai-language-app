// /api/auth/login.js

const connectDB = require("../database");
const jwt = require("jsonwebtoken");

// Load user model (ensures it's not re-registered during serverless cold starts)
const User = require("../../models/User");

module.exports = async (req, res) => {
  console.log("📥 Incoming login request:", req.method);

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { email, password } = req.body;

  if (!email?.trim() || !password?.trim()) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    console.log("🔌 Connecting to MongoDB...");
    await connectDB();

    console.log("🔍 Finding user...");
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    console.log("🔐 Comparing passwords...");
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    const secret = process.env.JWT_SECRET_KEY;
    if (!secret) {
      console.error("❌ JWT_SECRET_KEY is missing");
      throw new Error("JWT_SECRET_KEY not set in environment.");
    }

    console.log("🔑 Signing JWT...");
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      secret,
      { expiresIn: "1h" }
    );

    console.log("✅ Login successful");
    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        email: user.email,
      },
    });

  } catch (err) {
    console.error("❌ Login error:", err);
    return res.status(500).json({
      error: "Internal Server Error",
      message: err.message,
    });
  }
};
