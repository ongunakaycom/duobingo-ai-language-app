const connectDB = require("../../database");
const User = require("../../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

module.exports = async (req, res) => {
  console.log("📥 Incoming request:", req.method, req.body);

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { email, password } = req.body;

  if (!email?.trim() || !password?.trim()) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    // Connect to MongoDB
    console.log("🔌 Connecting to database...");
    await connectDB();
    console.log("🟢 MongoDB connected");

    // Check if user already exists
    console.log("🔍 Checking if user exists...");
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    // Hash password
    console.log("🔐 Hashing password...");
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    console.log("📝 Creating new user...");
    const newUser = new User({ email, password: hashedPassword });
    await newUser.save();
    console.log("✅ User created:", newUser._id);

    // Create JWT token
    console.log("🔑 Signing JWT...");
    const secret = process.env.JWT_SECRET_KEY;
    if (!secret) {
      throw new Error("JWT_SECRET_KEY is not set in environment variables.");
    }

    const token = jwt.sign(
      { userId: newUser._id, email: newUser.email },
      secret,
      { expiresIn: "1h" }
    );

    // Respond with success
    return res.status(201).json({
      message: "User created successfully",
      token,
      user: {
        id: newUser._id,
        email: newUser.email,
      },
    });

  } catch (error) {
    console.error("❌ Signup error:", error);

    return res.status(500).json({
      error: "Internal Server Error",
      message: error.message,
    });
  }
};
