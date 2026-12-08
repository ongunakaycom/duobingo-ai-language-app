const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// ⛔ Prevent re-defining the schema on re-execution
const userSchema = mongoose.models.User?.schema || new mongoose.Schema(
  {
    username: { type: String, unique: true, sparse: true }, // optional
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },

    // New accounts start unverified and cannot log in until the Gmail API
    // verification message is consumed. Legacy accounts are grandfathered.
    isEmailVerified: { type: Boolean, default: false, index: true },
    emailVerificationTokenHash: {
      type: String,
      default: null,
      index: true,
      // Only documents with a token are indexed. The unique/sparse pair keeps
      // many verified users (token = null) from colliding.
      sparse: true,
    },
    emailVerificationExpires: { type: Date, default: null },
    emailVerificationLastSentAt: { type: Date, default: null }
  },
  { timestamps: true } // optional: adds createdAt & updatedAt
);

// 🔐 Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// 🔍 Add instance method to validate password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ✅ Export (or reuse) model for serverless environments like Vercel
module.exports = mongoose.models.User || mongoose.model('User', userSchema, 'users');
