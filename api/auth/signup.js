// /api/auth/signup.js

const connectDB = require("../../database");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Ensure model is loaded once (important for Vercel serverless cold starts)
const User = require("../../models/User");

module.exports = async (req, res) => {
  console.log("📥 Incoming request:", req.method);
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

    console.log("🔍 Checking existing user...");
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    console.log("🔐 Hashing password...");
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log("📝 Creating user...");
    const newUser = await User.create({ email, password: hashedPassword });

    const secret = process.env.JWT_SECRET_KEY;
    if (!secret) {
      console.error("❌ JWT_SECRET_KEY is missing in env");
      throw new Error("JWT_SECRET_KEY not set in environment.");
    }

    console.log("🔑 Signing JWT...");
    const token = jwt.sign(
      { userId: newUser._id, email: newUser.email },
      secret,
      { expiresIn: "1h" }
    );

    console.log("✅ Signup success");
    return res.status(201).json({
      message: "User created successfully",
      token,
      user: {
        id: newUser._id,
        email: newUser.email,
      },
    });
  } catch (err) {
    console.error("❌ Signup error:", err);
    return res.status(500).json({
      error: "Internal Server Error",
      message: err.message,
    });
  }
};
