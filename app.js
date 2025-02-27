require('dotenv').config(); // Load environment variables
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors'); // To allow cross-origin requests

const authRoutes = require('./api/auth'); // Import auth routes
const protectedRoutes = require('./api/protectedRoute'); // Import protected routes

const app = express();

// CORS configuration to allow the Vercel frontend domain
const corsOptions = {
  origin: 'https://duobingo-is-a-duolingo-inspired-web-application.vercel.app', // Frontend URL
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],  // Allow OPTIONS method for preflight
  allowedHeaders: ['Content-Type', 'Authorization'],  // Allow necessary headers
  preflightContinue: false,  // Let CORS handle the OPTIONS response itself
  optionsSuccessStatus: 204, // Status code for successful OPTIONS response
};

// Apply CORS globally
app.use(cors(corsOptions));

// Middleware to parse JSON requests
app.use(express.json());

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.log('MongoDB connection error: ', err));

// Use authentication routes
app.use('/api/auth', authRoutes);

// Use protected routes
app.use('/api', protectedRoutes);

// Handle preflight OPTIONS requests (CORS)
app.options('*', cors(corsOptions)); // Explicitly handle OPTIONS requests if necessary

// Export the app (for serverless deployment with Vercel)
module.exports = app;  // Don't forget to export the app for serverless deployment
