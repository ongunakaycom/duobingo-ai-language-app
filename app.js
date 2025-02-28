require('dotenv').config(); // Load environment variables

const { MongoClient, ServerApiVersion } = require('mongodb');

// Retrieve values from environment variables
const MONGO_USER = process.env.MONGO_USER;
const MONGO_PASSWORD = process.env.MONGO_PASSWORD;
const MONGO_URI = `mongodb+srv://${MONGO_USER}:${MONGO_PASSWORD}@cluster0.mvefe.mongodb.net/sample_mflix?retryWrites=true&w=majority&appName=Cluster0`;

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
    await client.connect(); // Connect to MongoDB
    console.log("✅ Connected to MongoDB successfully");

    // Check if the connection works
    const db = client.db("admin"); 
    await db.command({ ping: 1 }); 
    console.log("✅ Ping successful - Connection is active");

  } catch (err) {
    console.error("❌ MongoDB Connection Error:", err);
    process.exit(1);
  }
}

run();
