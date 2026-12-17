import jwt from 'jsonwebtoken';

// ==========================================
// 🛡️ AUTHENTICATION MIDDLEWARE
// ==========================================
// This middleware runs BEFORE protected routes
// It verifies the JWT token sent by the client

const auth = (req, res, next) => {
  
  // Step 1: Get the Authorization header
  // Format expected: "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  const authHeader = req.headers.authorization;

  // Step 2: Check if header exists and starts with "Bearer "
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ success: false, message: "Authorization token required!" });
  }

  // Step 3: Extract the token (remove "Bearer " prefix)
  // "Bearer token123" -> split(" ") -> ["Bearer", "token123"] -> [1] -> "token123"
  const token = authHeader.split(" ")[1];

  try {
    // Step 4: Verify the token using JWT_SECRET
    // jwt.verify() will:
    // - Check if token was signed with our secret
    // - Check if token hasn't expired
    // - Decode the payload (userId, username)
    const decodedUser = jwt.verify(token, process.env.JWT_SECRET);
    
    // Step 5: Attach decoded user data to request object
    // Now any route using this middleware can access req.user
    req.user = decodedUser;
    
    // Step 6: Call next() to proceed to the actual route handler
    next();
    
  } catch (error) {
    // If token is invalid, expired, or tampered with, this catches it
    console.log('Token verification error:', error.message);
    return res.status(401).json({ 
      success: false, 
      message: "Invalid or expired token!" 
    });
  }
};

export default auth;
