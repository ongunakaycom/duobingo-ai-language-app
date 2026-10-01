// api/_lib/database.js
const mongoose = require("mongoose");

let isConnected = false;

const connectDB = async () => {
  if (isConnected) return;

  const MONGODB_URI = process.env.MONGO_URI;   // ✅ MONGO_URI (MONGODB değil)
  if (!MONGODB_URI) {
    throw new Error("MONGO_URI is not defined in environment variables.");
  }

  try {
    await mongoose.connect(MONGODB_URI, {
      dbName: "DUOLINGO",                       // ✅ Zorunlu DB adı
      serverSelectionTimeoutMS: 5000,
    });

    isConnected = true;
    console.log("✅ MongoDB connected to DUOLINGO");
  } catch (error) {
    console.error("❌ MongoDB connection error:", error.message);
    throw error;
  }
};

module.exports = connectDB;