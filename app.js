require('dotenv').config();  // Load environment variables 

const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion } = require('mongodb');

const app = express();

// Configuration object
const config = {
  mongoUri: process.env.MONGO_URI,
  connectTimeoutMS: 30000,  // 30 seconds timeout
  socketTimeoutMS: 45000,   // 45 seconds socket timeout
  frontendDomain: 'https://duobingo-is-a-duolingo-inspired-web-application.vercel.app',
  backendDomain: 'https://duolingo-vue-backend.vercel.app',
};

// CORS Configuration
const corsOptions = {
  origin: [config.frontendDomain, config.backendDomain],  // Add allowed origins
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],  // Make sure 'OPTIONS' is included
  allowedHeaders: ['Content-Type', 'Authorization'],  // Include required headers
  credentials: true, // Ensure credentials (cookies) are allowed if needed
};

app.use(cors(corsOptions));


// Apply CORS middleware
app.use(cors(corsOptions));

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
  res.send('✅ Backend is running and CORS is configured!');
});

// Start the Express server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server is running on port ${PORT}`);
});
