const express = require('express');
const app = express();
const authRoutes = require('./api/auth');  // Assuming the routes are in `api/auth`
const protectedRoutes = require('./api/protectedRoute'); // Assuming protected routes are in `api/protectedRoute`

app.use(express.json());  // To parse incoming JSON requests

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api', protectedRoutes);

module.exports = app;
