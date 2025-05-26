const connectDB = require("../../database");
const User = require("../../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

module.exports = async (req, res) => {
  console.log("📥 Incoming request:", req.method, req.body);

  if (req.method !== "POST") {
    console.log("⛔ Invalid method");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { email, password } = req.body;

  if (!email || !password) {
    console.log("⚠️ Missing email or password");
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    console.log("🔌 Connecting to DB...");
    await connectDB();
    console.log("🟢 DB Connected");

    console.log("🔎 Checking for existing user...");
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log("❗ User already exists:", email);
      return res.status(400).json({ error: "User already exists" });
    }

    console.log("🔐 Hashing password...");
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log("📝 Creating new user...");
    const newUser = new User({ email, password: hashedPassword });
    await newUser.save();
    console.log("✅ User saved:", newUser._id);

    console.log("🔑 Generating JWT...");
    const token = jwt.sign(
      { userId: newUser._id, email: newUser.email },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "1h" }
    );

    console.log("🎉 Signup successful");
    return res.status(201).json({
      message: "User created successfully",
      token,
      user: { id: newUser._id, email: newUser.email }
    });

  } catch (error) {
    console.error("❌ Signup error:", error.message);
    return res.status(500).json({
      error: "Internal Server Error",
      message: error.message,
      stack: error.stack
    });
  }
};
