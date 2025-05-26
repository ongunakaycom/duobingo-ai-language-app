require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../../models/User'); // Adjust the path if needed

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
}).then(() => {
  console.log('🟢 MongoDB connected');
}).catch(err => {
  console.error('🔴 MongoDB connection error:', err);
});

// Main function
(async () => {
  try {
    const users = await User.find({});
    for (const user of users) {
      const alreadyHashed = user.password.startsWith('$2'); // bcrypt hashes start with "$2"
      if (!alreadyHashed) {
        const hashedPassword = await bcrypt.hash(user.password, 10);
        user.password = hashedPassword;
        await user.save();
        console.log(`🔐 Hashed password for ${user.email}`);
      } else {
        console.log(`✅ Already hashed: ${user.email}`);
      }
    }

    console.log('✅ All users processed.');
  } catch (err) {
    console.error('❌ Error during hashing:', err);
  } finally {
    mongoose.connection.close();
  }
})();
