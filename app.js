require('dotenv').config();  // Load environment variables

const { MongoClient, ServerApiVersion } = require('mongodb');

// Retrieve MongoDB credentials from environment variables
const MONGO_USER = process.env.MONGO_USER;
const MONGO_PASSWORD = process.env.MONGO_PASSWORD;

// Check if credentials are available
if (!MONGO_USER || !MONGO_PASSWORD) {
  console.error("❌ Missing MongoDB credentials in environment variables");
  process.exit(1); // Exit the app if the credentials are missing
}

// Construct the MongoDB URI
const MONGO_URI = `mongodb+srv://${MONGO_USER}:${MONGO_PASSWORD}@cluster0.mvefe.mongodb.net/sample_mflix?retryWrites=true&w=majority&appName=Cluster0`;

console.log("Mongo URI:", MONGO_URI); // Log the Mongo URI for debugging

const client = new MongoClient(MONGO_URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
  connectTimeoutMS: 30000,  // 30 seconds timeout
  socketTimeoutMS: 45000,   // 45 seconds socket timeout
});

async function run() {
  try {
    // Connect to MongoDB
    await client.connect();
    console.log("✅ Connected to MongoDB successfully");

    // Check if the connection works
    const db = client.db("admin");
    await db.command({ ping: 1 });
    console.log("✅ Ping successful - Connection is active");

  } catch (err) {
    // Handle MongoDB connection error
    console.error("❌ MongoDB Connection Error:", err);
    process.exit(1);
  }
}

run();
