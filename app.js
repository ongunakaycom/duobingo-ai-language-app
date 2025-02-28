require('dotenv').config();

const { MongoClient, ServerApiVersion } = require('mongodb');

const MONGO_USER = process.env.MONGO_USER;
const MONGO_PASSWORD = process.env.MONGO_PASSWORD;

const MONGO_URI = `mongodb+srv://${MONGO_USER}:${MONGO_PASSWORD}@cluster0.mvefe.mongodb.net/sample_mflix?retryWrites=true&w=majority&appName=Cluster0`;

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
    await client.connect(); // Connect to MongoDB
    console.log("✅ Connected to MongoDB successfully");

    const db = client.db("sample_mflix");
    await db.command({ ping: 1 });
    console.log("✅ Ping successful - Connection is active");
  } catch (err) {
    console.error("❌ MongoDB Connection Error:", err);
  }
}

run();
