const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('./api/auth/auth');  // Correct import path

const app = express();

// Middleware to parse incoming request bodies
app.use(express.json()); // This line is important to parse JSON request body

// CORS configuration
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? 'https://duolingo-is-a-duolingo-inspired-web-application.vercel.app'
    : 'http://localhost:3000', // Add local frontend URL for development.
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 30000,  // Wait 30 seconds before throwing a connection timeout
  socketTimeoutMS: 45000,          // Set socket timeout to 45 seconds
})
.then(() => {
  console.log('MongoDB connected successfully');
})
.catch(err => {
  console.error('MongoDB connection error: ', err);
  process.exit(1); // Stop if DB connection fails
});

// Use the authentication routes (signup)
app.use('/api/auth', authRoutes);

// Other routes, if any, can be added here

// Start the server
const port = process.env.PORT || 5000; // Default to port 5000 if PORT is not set in .env
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

// Export app
module.exports = app;
