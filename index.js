// index.js
const serverless = require('serverless-http');
const app = require('./app');  // Your express app

module.exports.handler = serverless(app);  // This line wraps your express app for serverless deployment
