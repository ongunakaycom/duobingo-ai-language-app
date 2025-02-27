const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('./api/auth');
const protectedRoutes = require('./api/protectedRoute'); // Protected routes

const app = express();

// CORS configuration
const corsOptions = {
  origin: process.env.NODE_ENV === 'production'
    ? 'https://duolingo-vue-backend-ongun-akays-projects.vercel.app'
    : 'https://duolingo-vue-backend-git-main-ongun-akays-projects.vercel.app', // Set your preview/assigned Vercel domains
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  preflightContinue: false,
  optionsSuccessStatus: 204,
};


app.use(cors(corsOptions));

// MongoDB connection (updated to avoid deprecated options)
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.log('MongoDB connection error: ', err));

// Use the authentication and protected routes
app.use('/api/auth', authRoutes); // Authentication routes (signup, login, etc.)
app.use('/api', protectedRoutes); // Protected routes (e.g., /profile)

// Allow preflight CORS requests
app.options('*', cors(corsOptions));

module.exports = app;
