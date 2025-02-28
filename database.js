require('dotenv').config();
const { MongoClient, ServerApiVersion } = require('mongodb');

// Load the connection string from .env
const client = new MongoClient(process.env.MONGO_URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
  connectTimeoutMS: 30000, 
  socketTimeoutMS: 45000,
});

async function connectDB() {
  try {
    await client.connect();
    console.log("✅ Connected to MongoDB successfully");
    return client.db("sample_mflix"); // Use the correct database name
  } catch (err) {
    console.error("❌ MongoDB Connection Error:", err);
    process.exit(1);
  }
}

module.exports = connectDB;
