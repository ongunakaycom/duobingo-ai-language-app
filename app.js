const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('./api/auth/auth'); // Corrected path for auth routes
const protectedRoutes = require('./api/protectedRoute'); // Protected routes

const app = express();

// Middleware for parsing JSON bodies
app.use(express.json());

// CORS configuration
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? 'https://duobingo-is-a-duolingo-inspired-web-application.vercel.app'
    : 'http://localhost:3000', // Add local frontend URL for development
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.log('MongoDB connection error: ', err));

// Use the authentication and protected routes
app.use('/api/auth', authRoutes); // Authentication routes (signup, login, etc.)
app.use('/api', protectedRoutes); // Protected routes (e.g., /profile)

// Allow preflight CORS requests
app.options('*', cors(corsOptions));

module.exports = app; // Export app
