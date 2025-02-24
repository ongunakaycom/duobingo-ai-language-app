require('dotenv').config(); // Load environment variables
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors'); // To allow cross-origin requests

const authRoutes = require('./api/auth'); // Import auth routes
const protectedRoutes = require('./api/protectedRoute'); // Import protected routes

const app = express();

// CORS configuration to allow the Vercel frontend domain
const corsOptions = {
  origin: 'https://duobingo-is-a-duolingo-inspired-web-application.vercel.app', // Replace with your frontend URL on Vercel
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
};

app.use(cors(corsOptions)); // Apply CORS middleware with the options

// Middleware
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

// Serverless Vercel - No need for a specific port as Vercel handles it
module.exports = app; // Export for Vercel serverless
