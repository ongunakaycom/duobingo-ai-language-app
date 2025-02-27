const express = require("express");
const app = express();
const authRouter = require("./api/auth/signup"); // Import the signup route

app.use(express.json()); // Enable parsing of JSON requests

// Use the auth routes under `/api/auth/` endpoint
app.use("/api/auth", authRouter);

module.exports = app;
