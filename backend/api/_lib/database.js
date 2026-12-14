// api/_lib/database.js
const mongoose = require("mongoose");
const { LEGACY_USER_CUTOFF } = require("../../services/auth/legacyAccount");

let isConnected = false;

const connectDB = async () => {
  if (isConnected) return;

  const MONGODB_URI = process.env.MONGO_URI;   // ✅ MONGO_URI (MONGODB değil)
  if (!MONGODB_URI) {
    throw new Error("MONGO_URI is not defined in environment variables.");
  }

  try {
    // Use the database name from MONGO_URI (e.g. /duobingo) instead of
    // hardcoding a project-specific database name.
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    // Grandfather accounts that existed before email verification was enabled.
    // New signups have createdAt after the cutoff and remain unverified.
    const legacyMigration = await mongoose.connection.collection("users").updateMany(
      {
        isEmailVerified: { $ne: true },
        $or: [
          { createdAt: { $lt: LEGACY_USER_CUTOFF } },
          { createdAt: { $exists: false } },
        ],
      },
      {
        $set: { isEmailVerified: true },
        $unset: {
          emailVerificationTokenHash: "",
          emailVerificationExpires: "",
          emailVerificationLastSentAt: "",
        },
      }
    );

    isConnected = true;
    console.log("✅ MongoDB connected");
    if (legacyMigration.modifiedCount) {
      console.log(`[auth] grandfathered ${legacyMigration.modifiedCount} accounts created before the email-verification cutoff`);
    }
  } catch (error) {
    console.error("❌ MongoDB connection error:", error.message);
    throw error;
  }
};

module.exports = connectDB;
