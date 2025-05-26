const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, sparse: true }, // optional
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});

// 🔐 Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// 🔍 Method to compare password during login
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ✅ Use existing model if already declared to avoid Vercel function issues
module.exports =
  mongoose.models.User || mongoose.model('User', userSchema, 'users');
// ------------------------------------------------------^
// Force Mongoose to use the "users" collection exactly
