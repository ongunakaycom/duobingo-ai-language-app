require('dotenv').config(); // Load environment variables

const { MongoClient, ServerApiVersion } = require('mongodb');

// ✅ Ensure this matches what you set in your .env and Vercel
const MONGO_URI = process.env.MONGODB_URI;

if (!MONGO_URI) {
  console.error("❌ MONGODB_URI not set in environment variables.");
  process.exit(1);
}

const client = new MongoClient(MONGO_URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
  connectTimeoutMS: 30000,
  socketTimeoutMS: 45000,
});

async function run() {
  try {
    await client.connect();
    console.log("✅ Connected to MongoDB Atlas");

    // ✅ Use your actual DB name here
    const db = client.db("DUOLINGO");

    // Check if connection works
    await db.command({ ping: 1 });
    console.log("✅ Ping to DUOLINGO DB successful");
    
    // Optional: return db object if you're exporting it for routes
    return db;

  } catch (err) {
    console.error("❌ MongoDB connection failed:", err);
    process.exit(1);
  }
}

run();
