const connectDB = require("../../database"); // Import database connection

module.exports = async (req, res) => {
  // Allowed origins (frontend and backend)
  const allowedOrigins = [
    'https://duobingo-is-a-duolingo-inspired-web-application.vercel.app', // Frontend domain
    'https://duolingo-vue-backend.vercel.app', // Backend domain (if you want to allow requests from the backend itself)
  ];

  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    // If the origin matches one of the allowed origins, set CORS headers
    res.setHeader('Access-Control-Allow-Origin', origin); // Dynamically set the allowed origin
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS'); // Allowed methods
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization'); // Allowed headers
    res.setHeader('Access-Control-Allow-Credentials', 'true'); // Allow cookies and credentials
  }

  // Handle preflight (OPTIONS) request
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const db = await connectDB(); // Connect to MongoDB
    const users = db.collection("users"); // Collection name

    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    // Check if user already exists
    const existingUser = await users.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    // Insert new user
    const newUser = { email, password };
    await users.insertOne(newUser);

    res.status(201).json({ message: "User created successfully", user: newUser });
  } catch (error) {
    console.error("❌ MongoDB Error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};
