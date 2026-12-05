const connectDB = require("../api/database");

module.exports = async (req, res) => {
  try {
    await connectDB();
    res.status(200).json({ message: "MongoDB connected ✅" });
  } catch (err) {
    res.status(500).json({
      error: "Connection failed ❌",
      message: err.message,
      stack: err.stack
    });
  }
};
