// app.js

require('dotenv').config();  // Load environment variables 

const express = require('express');
const { MongoClient, ServerApiVersion } = require('mongodb');
const cors = require('cors'); 

const corsOptions = {
  origin: '*',  // Allow all origins, or replace with specific domains
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true, // Allow credentials (cookies)
};

// Apply CORS middleware globally
app.use(cors(corsOptions));

const app = express();

// Configuration object
const config = {
  mongoUri: process.env.MONGO_URI,
  connectTimeoutMS: 30000,  // 30 seconds timeout
  socketTimeoutMS: 45000,   // 45 seconds socket timeout
};

// Middleware for JSON parsing
app.use(express.json());

if (!config.mongoUri) {
  console.error("❌ Missing MongoDB URI in environment variables");
  process.exit(1);  // Exit if the Mongo URI is missing
}

const client = new MongoClient(config.mongoUri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
  connectTimeoutMS: config.connectTimeoutMS,
  socketTimeoutMS: config.socketTimeoutMS,
});

async function run() {
  try {
    await client.connect(); // Connect to MongoDB
    console.log("✅ Connected to MongoDB successfully");

    // Check if the connection works
    const db = client.db("sample_mflix");
    await db.command({ ping: 1 });
    console.log("✅ Ping successful - Connection is active");
  } catch (err) {
    console.error("❌ MongoDB Connection Error:", err);
    process.exit(1);
  }
}

run();

// Example route to check if server is running
app.get('/', (req, res) => {
  res.send('✅ Backend is running!');
});

// Start the Express server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server is running on port ${PORT}`);
});
