// app.js
require('dotenv').config(); // Load environment variables 
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors'); // To allow cross-origin requests

const authRoutes = require('./api/auth'); // Import auth routes
const protectedRoutes = require('./api/protectedRoute'); // Import protected routes

const app = express();

// CORS configuration to allow the Vercel frontend domain
const corsOptions = {
  origin: [
    'https://duobingo-is-a-duolingo-inspired-web-application.vercel.app', // Old frontend domain
    'https://duolingo-vue-backend-av3fxr32t-ongun-akays-projects.vercel.app' // New backend URL (if this is relevant for your backend)
  ], 
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

// Apply CORS globally
app.use(cors(corsOptions));

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.log('MongoDB connection error: ', err));

// Use authentication routes (updated to match /api/signup)
app.use('/api', authRoutes);  // /api/signup will be handled by this

// Use protected routes
app.use('/api', protectedRoutes);

// Explicitly handle OPTIONS requests to avoid CORS preflight issues
app.options('*', cors(corsOptions));  // This explicitly allows preflight requests

// Export the app for serverless deployment
module.exports = app;
