const connectDB = require("../../database");
const bcrypt = require("bcryptjs");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const db = await connectDB();
    const users = db.collection("users");

    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    // Check if user already exists
    const existingUser = await users.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    // 🔐 Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user with hashed password
    const result = await users.insertOne({ email, password: hashedPassword });

    res.status(201).json({
      message: "User created successfully",
      user: { email, _id: result.insertedId }
    });
  } catch (error) {
    console.error("❌ MongoDB Error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};
