const app = require("./app");
const serverless = require("serverless-http");

// Wrap the Express app with serverless-http
module.exports.handler = serverless(app);
