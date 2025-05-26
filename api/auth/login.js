require('dotenv').config();
const { MongoClient, ServerApiVersion } = require('mongodb');

// Create MongoDB client instance outside the handler to reuse across invocations
const client = new MongoClient(process.env.MONGO_URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
  connectTimeoutMS: 30000,
  socketTimeoutMS: 45000,
});

// Cached connection
let dbInstance;

async function connectToDatabase() {
  if (!dbInstance) {
    await client.connect();
    dbInstance = client.db("duolingo-vue-backend");
  }
  return dbInstance;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const db = await connectToDatabase();
    const users = db.collection("users");

    const user = await users.findOne({ email });

    if (!user || user.password !== password) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Optional: Remove sensitive fields before returning user object
    const { password: _, ...safeUser } = user;

    return res.status(200).json({ message: "Login successful", user: safeUser });
  } catch (error) {
    console.error("❌ Login Error:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};
