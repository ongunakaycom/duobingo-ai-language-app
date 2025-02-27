const app = require('./app');
const express = require('express');

const port = process.env.PORT || 3000;

// Start the Express server
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});

module.exports = app;
