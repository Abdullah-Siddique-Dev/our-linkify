import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/users.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// ==========================================
// 📝 REGISTER ROUTE - Create a new user
// ==========================================
router.post('/register', async (req, res) => {
  try {
    // Step 1: Extract username and password from request body
    const { username, password } = req.body;

    // Step 2: Validate input - make sure both fields are provided
    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username and password are required' 
      });
    }

    // Step 3: Validate password length
    if (password.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: 'Password must be at least 6 characters long' 
      });
    }

    // Step 4: Check if username already exists
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username already exists' 
      });
    }

    // Step 5: Hash the password
    // bcrypt.hash(password, saltRounds)
    // saltRounds = 10 means the algorithm will run 2^10 times
    // Higher = more secure but slower
    const hashedPassword = await bcrypt.hash(password, 10);

    // Step 6: Create new user with hashed password
    const user = new User({
      username,
      password: hashedPassword  // Store ONLY the hashed version
    });

    // Step 7: Save to database
    await user.save();

    // Step 8: Send success response (don't send password back!)
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: { 
        id: user._id, 
        username: user.username 
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});

// ==========================================
// 🔐 LOGIN ROUTE - Verify credentials
// ==========================================
router.post('/login', async (req, res) => {
  try {
    // Step 1: Extract username and password from request
    const { username, password } = req.body;

    // Step 2: Validate input
    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username and password are required' 
      });
    }

    // Step 3: Find user by username
    // findOne() returns the first matching document or null
    const user = await User.findOne({ username });
    
    // Step 4: Check if user exists
    // Note: We use same error message for both cases (security best practice)
    // This prevents attackers from knowing which usernames exist
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid username or password' 
      });
    }

    // Step 5: Verify password using bcrypt
    // bcrypt.compare() hashes the plain password and compares with stored hash
    // Returns true if they match, false otherwise
    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid username or password' 
      });
    }

    // Step 6: Generate JWT (JSON Web Token)
    // jwt.sign(payload, secret, options)
    // - payload: data to encode in token
    // - secret: key used to sign the token (must be same for verify)
    // - options: expiresIn sets token lifetime
    const token = jwt.sign(
      { 
        userId: user._id,           // Store user ID in token
        username: user.username     // Store username in token
      },
      process.env.JWT_SECRET,       // Secret key from .env file
      { expiresIn: '7d' }           // Token expires in 7 days
    );

    // Step 7: Send success response with token
    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,                        // Client will store this token
      user: {
        id: user._id,
        username: user.username
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});

// ==========================================
// 👤 GET PROFILE - Protected route example
// ==========================================
// This route uses 'auth' middleware to verify token
router.get('/profile', auth, async (req, res) => {
  try {
    // req.user is set by auth middleware after verifying token
    const user = await User.findById(req.user.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    res.status(200).json({
      success: true,
      user
    });

  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});

export default router;
