const connectDB = require("../../database");
const User = require("../../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Security constants
const JWT_EXPIRATION = '1h';
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 minutes
const MAX_LOGIN_ATTEMPTS = 5;

module.exports = async (req, res) => {
  // Validate HTTP method
  if (req.method !== 'POST') {
    return res.setHeader('Allow', ['POST']).status(405).json({ 
      error: 'Method Not Allowed' 
    });
  }

  const { email, password } = req.body;

  // Input validation
  if (!email?.trim() || !password?.trim()) {
    return res.status(400).json({ 
      error: 'Email and password are required' 
    });
  }

  try {
    await connectDB();
    
    // Find user with case-insensitive email
    const user = await User.findOne({ 
      email: { $regex: new RegExp(`^${email.trim()}$`, 'i') } 
    });

    if (!user) {
      // Generic error message to prevent user enumeration
      return res.status(401).json({ 
        error: 'Invalid credentials' 
      });
    }

    // Check if account is locked
    if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS && 
        Date.now() - user.lastFailedLogin < RATE_LIMIT_WINDOW) {
      return res.status(429).json({
        error: 'Account temporarily locked. Try again later.'
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      // Update failed login attempts
      await User.updateOne(
        { _id: user._id },
        { 
          $inc: { failedLoginAttempts: 1 },
          $set: { lastFailedLogin: Date.now() } 
        }
      );
      
      return res.status(401).json({ 
        error: 'Invalid credentials' 
      });
    }

    // Reset failed attempts on successful login
    if (user.failedLoginAttempts > 0) {
      await User.updateOne(
        { _id: user._id },
        { 
          $set: { 
            failedLoginAttempts: 0,
            lastFailedLogin: null 
          } 
        }
      );
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id,
        email: user.email,
        // Add other claims as needed
      },
      process.env.JWT_SECRET_KEY,
      { 
        expiresIn: JWT_EXPIRATION,
        issuer: 'your-app-name',
        audience: 'your-app-client'
      }
    );

    // Secure cookie settings if using cookies
    const secureCookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 3600000 // 1 hour
    };

    return res
      .status(200)
      .json({
        message: 'Login successful',
        token,
        user: {
          id: user._id,
          email: user.email,
          // Only include non-sensitive user data
        },
      });

  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ 
      error: 'Internal Server Error',
      // Don't expose detailed error messages in production
      message: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};