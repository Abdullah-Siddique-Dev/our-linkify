# 🔐 Login API with JWT Authentication

## 📚 **What You'll Learn**

This project teaches you how to build a complete authentication system with:
- ✅ User registration with password hashing
- ✅ Login with username & password verification
- ✅ JWT token generation and verification
- ✅ Protected routes using middleware
- ✅ MongoDB database integration

---

## 🏗️ **Project Structure**

```
Module 13-16/
├── index.js              # Main server file
├── .env                  # Environment variables (secrets)
├── package.json          # Dependencies
├── models/
│   └── users.js         # User database schema
├── routes/
│   └── users.js         # Login, register, profile routes
├── middleware/
│   └── auth.js          # JWT verification middleware
└── test-api.rest        # API testing file
```

---

## 🎯 **How It Works - Step by Step**

### **1. User Registration Flow**

```
Client Request → Validation → Hash Password → Save to DB → Success Response
```

**What happens:**
1. User sends `{ username, password }` to `/api/users/register`
2. Server validates: both fields present, password length ≥ 6
3. Server checks if username already exists
4. Password is hashed using bcrypt (irreversible)
5. User saved to MongoDB with hashed password
6. Server responds with user info (without password!)

**Why hash passwords?**
- Never store plain text passwords
- If database is compromised, passwords are still safe
- bcrypt uses "salting" - adds random data before hashing
- Even same passwords produce different hashes

---

### **2. Login Flow**

```
Client Request → Find User → Compare Passwords → Generate JWT → Send Token
```

**What happens:**
1. User sends `{ username, password }` to `/api/users/login`
2. Server finds user in database by username
3. Server compares plain password with hashed password using `bcrypt.compare()`
4. If match, server generates JWT token containing userId and username
5. Token is sent back to client
6. Client stores token (usually in localStorage or cookies)

**What is JWT (JSON Web Token)?**
- A signed piece of data containing user info
- Format: `header.payload.signature`
- Signed with secret key - can't be tampered with
- Has expiration time (we set 7 days)

**Token Example:**
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2NzYwY
  ↑ Header (algorithm)        ↑ Payload (data)        ↑ Signature
```

---

### **3. Protected Routes Flow**

```
Client Request + Token → Auth Middleware → Verify Token → Allow Access
```

**What happens:**
1. Client sends request with token in Authorization header
   - Format: `Authorization: Bearer <token>`
2. Auth middleware extracts token from header
3. Middleware verifies token using `jwt.verify(token, secret)`
4. If valid, decoded user data attached to `req.user`
5. Request proceeds to route handler
6. Route handler can access `req.user.userId` and `req.user.username`

**Example: Get Profile Route**
```javascript
router.get('/profile', auth, async (req, res) => {
  // auth middleware runs first
  // If token invalid, request stops here
  // If token valid, req.user is set
  
  const user = await User.findById(req.user.userId);
  res.json({ user });
});
```

---

## 🔑 **Key Concepts Explained**

### **1. Bcrypt - Password Hashing**

```javascript
// REGISTRATION
const hashedPassword = await bcrypt.hash('password123', 10);
// Result: $2b$10$rKjX9bZ.../mGxY.pXKhg2
// Every time you run this, you get a different hash!

// LOGIN
const isMatch = await bcrypt.compare('password123', hashedPassword);
// Returns: true or false
```

**Why bcrypt?**
- Slow by design (prevents brute force attacks)
- Auto-generates salt (random data)
- Industry standard for password hashing

---

### **2. JWT - Stateless Authentication**

**Traditional Session vs JWT:**

| Session-based | JWT-based |
|--------------|-----------|
| Store session ID in server | Store token in client |
| Server must lookup session | Server just verifies signature |
| Harder to scale | Easy to scale |
| Can revoke anytime | Can't revoke until expiry |

**JWT Structure:**
```javascript
// When creating token
jwt.sign(
  { userId: '123', username: 'john' },  // Payload (data)
  'secret-key',                          // Secret
  { expiresIn: '7d' }                   // Options
)

// When verifying token
const decoded = jwt.verify(token, 'secret-key');
// decoded = { userId: '123', username: 'john', iat: ..., exp: ... }
```

---

### **3. Middleware - Request Pipeline**

Middleware = functions that run before route handlers

```javascript
// Request flow:
Client → cors() → express.json() → auth() → Route Handler
```

**Example: Auth Middleware**
```javascript
const auth = (req, res, next) => {
  // 1. Extract token
  const token = req.headers.authorization?.split(' ')[1];
  
  // 2. Verify token
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  
  // 3. Attach user data to request
  req.user = decoded;
  
  // 4. Call next() to proceed to route handler
  next();
};
```

---

## 🚀 **How to Run**

### **Step 1: Make sure MongoDB is running**
```bash
# Check if MongoDB is running
mongosh

# If not running, start MongoDB service
# Windows: Start MongoDB service from Services
# Mac: brew services start mongodb-community
# Linux: sudo systemctl start mongod
```

### **Step 2: Update .env file**
Edit `.env` and change:
- `MONGODB_URI` - your MongoDB connection string
- `JWT_SECRET` - random secret key (keep it secret!)

### **Step 3: Start the server**
```bash
# Install dependencies (if not already)
pnpm install

# Run the server
pnpm start

# Or use watch mode (auto-restart on changes)
pnpm dev
```

You should see:
```
✅ Connected to MongoDB successfully
📊 Database: auth-api-db
🚀 Server is running on http://localhost:3000
```

---

## 🧪 **Testing the API**

### **Option 1: Using REST Client (VS Code Extension)**

1. Install "REST Client" extension
2. Open `test-api.rest` file
3. Click "Send Request" above each test

### **Option 2: Using PowerShell**

**Register a user:**
```powershell
$body = @{
    username = "testuser"
    password = "password123"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/users/register" `
    -Method POST `
    -ContentType "application/json" `
    -Body $body
```

**Login:**
```powershell
$body = @{
    username = "testuser"
    password = "password123"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:3000/api/users/login" `
    -Method POST `
    -ContentType "application/json" `
    -Body $body

$token = $response.token
Write-Host "Token: $token"
```

**Get Profile (with token):**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/users/profile" `
    -Method GET `
    -Headers @{ Authorization = "Bearer $token" }
```

---

## 🔍 **Common Errors & Solutions**

### **1. MongoDB Connection Error**
```
❌ MongoDB connection error: connect ECONNREFUSED
```
**Solution:** Start MongoDB service

### **2. JWT_SECRET not defined**
```
Error: secretOrPrivateKey must have a value
```
**Solution:** Add `JWT_SECRET` to `.env` file

### **3. Invalid token error**
```
{ success: false, message: "Invalid or expired token!" }
```
**Solution:** 
- Token expired (login again)
- Token malformed (check "Bearer " prefix)
- Wrong secret key (check .env)

### **4. Username already exists**
```
{ success: false, message: "Username already exists" }
```
**Solution:** Choose different username or delete existing user

---

## 📖 **Learning Checkpoints**

After completing this, you should understand:

- ✅ How to hash passwords with bcrypt
- ✅ How to verify passwords during login
- ✅ How to generate JWT tokens
- ✅ How to verify JWT tokens in middleware
- ✅ How to protect routes with authentication
- ✅ How to structure a Node.js API project
- ✅ How to handle errors gracefully
- ✅ Security best practices (never store plain passwords!)

---

## 🎓 **Next Steps**

Want to level up? Try adding:

1. **Email verification** - Send email on registration
2. **Password reset** - Forgot password functionality
3. **Refresh tokens** - Extend session without re-login
4. **Role-based access** - Admin vs User permissions
5. **Rate limiting** - Prevent brute force attacks
6. **Input sanitization** - Prevent injection attacks

---

## 📝 **Quick Reference**

### **API Endpoints**

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/` | No | Health check |
| POST | `/api/users/register` | No | Create new user |
| POST | `/api/users/login` | No | Login and get token |
| GET | `/api/users/profile` | Yes | Get user profile |

### **Response Codes**

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (invalid credentials/token) |
| 404 | Not Found |
| 500 | Server Error |

---

Happy coding! 🚀
