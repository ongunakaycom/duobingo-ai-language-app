// index.js
const app = require('./app'); // Import the Express app
const serverless = require('serverless-http'); // Import serverless-http to wrap the app

module.exports.handler = serverless(app); // Export the handler for Vercel
