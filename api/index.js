const express = require('express');
const serverless = require('serverless-http');  // Import serverless-http
const authRoutes = require('./auth/auth');  // Correct import path
const protectedRoutes = require('./protectedRoute'); // Import protected routes

const app = express();

// Middleware
app.use(express.json());  // For parsing application/json

// API routes
app.use('/api/auth', authRoutes);  // Mount the auth routes
app.use('/api', protectedRoutes);  // Mount protected routes

// Export as a serverless function
module.exports.handler = serverless(app);  // Wrap Express app for Vercel
