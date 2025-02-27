const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./api/auth');
const protectedRoutes = require('./api/protectedRoute');

const app = express();

// Middleware
app.use(cors());
app.use(express.json()); // ✅ Make sure this is included for POST requests
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api', protectedRoutes);

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.log('MongoDB connection error:', err));

module.exports = app;
