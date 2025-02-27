const app = require('./app'); // Import your Express app
const serverless = require('serverless-http'); // Import serverless-http

// Export the serverless handler as the default export
module.exports.handler = serverless(app);
