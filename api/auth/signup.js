const express = require("express");
const app = express();
const router = express.Router();

// Example POST route for signup
router.post("/", (req, res) => {
  const { username, password, email } = req.body;

  if (!username || !password || !email) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  // Here you would typically hash the password, save the user to DB, etc.
  // For the sake of the example, we're just sending back a success message.
  res.status(201).json({
    message: "User successfully signed up",
    data: { username, email },
  });
});

module.exports = router;
