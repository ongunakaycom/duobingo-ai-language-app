const app = require('./app');
const serverless = require('serverless-http');

// Export the handler function for serverless deployment on Vercel
module.exports.handler = serverless(app);
