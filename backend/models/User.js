const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// ⛔ Prevent re-defining the schema on re-execution
const userSchema = mongoose.models.User?.schema || new mongoose.Schema(
  {
    username: { type: String, unique: true, sparse: true }, // optional

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    // Password is optional: Google-only accounts have no password.
    // Password login returns a clear error when password is null.
    password: { type: String, required: false, default: null },

    // Google OAuth subject (sub claim) — links a Google account to this user.
    // Sparse unique index allows many users without a googleSub (nulls don't collide).
    googleSub: { type: String, sparse: true, index: true, unique: true, default: null },

    // authProvider: 'local' = email/password only, 'google' = Google only, 'hybrid' = both
    authProvider: {
      type: String,
      enum: ['local', 'google', 'hybrid'],
      default: 'local',
    },

    // New accounts start unverified and cannot log in until the Gmail API
    // verification message is consumed. Legacy accounts are grandfathered.
    // Google-created accounts are verified immediately.
    isEmailVerified: { type: Boolean, default: false, index: true },
    emailVerificationTokenHash: {
      type: String,
      default: null,
      index: true,
      sparse: true,
    },
    emailVerificationExpires: { type: Date, default: null },
    emailVerificationLastSentAt: { type: Date, default: null }
  },
  { timestamps: true } // adds createdAt & updatedAt
);

// 🔐 Hash password before saving — only when a password is actually present
// Mongoose 9.x promise-based pre hook: do NOT declare a `next` callback.
// Declaring `next` on an async hook makes Mongoose pass `undefined`,
// causing "TypeError: next is not a function" on save/create.
userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// 🔍 Instance method to validate password — returns false for Google-only accounts
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// ✅ Export (or reuse) model for serverless environments like Vercel
module.exports = mongoose.models.User || mongoose.model('User', userSchema, 'users');
