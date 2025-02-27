const app = require('./app');
const serverless = require('serverless-http');

// Export handler for Vercel
module.exports.handler = serverless(app);
