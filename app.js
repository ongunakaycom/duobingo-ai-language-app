// app.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors'); // To allow cross-origin requests
const authRoutes = require('./api/auth');
const protectedRoutes = require('./api/protectedRoute'); // Protected routes

const app = express();

// CORS configuration
const corsOptions = {
  origin: 'https://duobingo-is-a-duolingo-inspired-web-application.vercel.app', // Frontend URL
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

module.exports = app;
