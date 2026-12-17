# 🚀 Quick Cheatsheet - Authentication Concepts

## 🔐 **Password Hashing with Bcrypt**

### **What is Hashing?**
- One-way function: `password` → `$2b$10$abc123...` (can't reverse)
- Same password + different salt = different hash
- Takes time to compute (protects against brute force)

### **Code Examples**

```javascript
// HASH PASSWORD (During Registration)
const bcrypt = require('bcrypt');
const saltRounds = 10; // 2^10 = 1024 iterations

const plainPassword = 'myPassword123';
const hashedPassword = await bcrypt.hash(plainPassword, saltRounds);

console.log(plainPassword);    // 'myPassword123'
console.log(hashedPassword);   // '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'
```

```javascript
// VERIFY PASSWORD (During Login)
const isMatch = await bcrypt.compare('myPassword123', hashedPassword);
console.log(isMatch); // true

const isMatch2 = await bcrypt.compare('wrongPassword', hashedPassword);
console.log(isMatch2); // false
```

---

## 🎫 **JWT (JSON Web Token)**

### **What is JWT?**
A token containing encoded data that can be verified without database lookup.

### **JWT Structure**
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiIxMjMiLCJ1c2VybmFtZSI6ImpvaG4ifQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
└──────────── HEADER ────────────┘ └───────────── PAYLOAD ──────────────┘ └──────────── SIGNATURE ────────────┘
```

**Decoded:**
```javascript
// HEADER
{
  "alg": "HS256",    // Algorithm
  "typ": "JWT"       // Type
}

// PAYLOAD
{
  "userId": "123",
  "username": "john",
  "iat": 1516239022,  // Issued at (timestamp)
  "exp": 1516325422   // Expiry (timestamp)
}

// SIGNATURE = Hash(Header + Payload + Secret)
```

### **Code Examples**

```javascript
const jwt = require('jsonwebtoken');

// CREATE TOKEN
const token = jwt.sign(
  { userId: user._id, username: user.username }, // Payload
  process.env.JWT_SECRET,                        // Secret key
  { expiresIn: '7d' }                            // Options
);

console.log(token);
// Output: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

```javascript
// VERIFY TOKEN
try {
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  console.log(decoded);
  // Output: { userId: '...', username: 'john', iat: ..., exp: ... }
} catch (error) {
  console.log('Invalid token!');
}
```

---

## 🛡️ **Middleware Concept**

### **What is Middleware?**
Functions that execute BEFORE your route handler.

### **Request Flow**
```
Client Request
    ↓
app.use(cors())           // Middleware 1
    ↓
app.use(express.json())   // Middleware 2
    ↓
app.use('/api', routes)   // Routes
    ↓
router.get('/profile', auth, handler)
                       ↑       ↑
                   Middleware  Route Handler
                       ↓
                   response
```

### **Code Example**

```javascript
// AUTH MIDDLEWARE
const auth = (req, res, next) => {
  // 1. Get token from header
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ message: 'No token' });
  }

  // 2. Extract token
  const token = authHeader.split(' ')[1]; // "Bearer TOKEN" → "TOKEN"

  // 3. Verify token
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 4. Attach user to request
    req.user = decoded;
    
    // 5. Continue to next middleware/route
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

// USING MIDDLEWARE
router.get('/profile', auth, (req, res) => {
  // auth middleware already verified token
  // req.user is now available
  res.json({ user: req.user });
});
```

---

## 🔄 **Complete Authentication Flow**

### **1. REGISTRATION**
```javascript
// CLIENT
fetch('/api/users/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'john', password: 'pass123' })
});

// SERVER
router.post('/register', async (req, res) => {
  const { username, password } = req.body;
  
  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);
  
  // Save user
  const user = new User({ username, password: hashedPassword });
  await user.save();
  
  res.status(201).json({ success: true });
});
```

### **2. LOGIN**
```javascript
// CLIENT
const response = await fetch('/api/users/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'john', password: 'pass123' })
});

const data = await response.json();
localStorage.setItem('token', data.token); // Store token

// SERVER
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  
  // Find user
  const user = await User.findOne({ username });
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });
  
  // Verify password
  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) return res.status(401).json({ message: 'Invalid credentials' });
  
  // Generate token
  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  
  res.json({ success: true, token });
});
```

### **3. ACCESSING PROTECTED ROUTES**
```javascript
// CLIENT
const token = localStorage.getItem('token');

fetch('/api/users/profile', {
  headers: {
    'Authorization': `Bearer ${token}`  // Send token in header
  }
});

// SERVER
router.get('/profile', auth, async (req, res) => {
  // auth middleware verifies token first
  const user = await User.findById(req.user.userId);
  res.json({ user });
});
```

---

## 🎯 **Quick MongoDB Queries**

```javascript
// FIND ONE USER
const user = await User.findOne({ username: 'john' });

// FIND BY ID
const user = await User.findById('507f1f77bcf86cd799439011');

// CREATE USER
const user = new User({ username: 'john', password: 'hash' });
await user.save();

// UPDATE USER
await User.findByIdAndUpdate(userId, { username: 'newname' });

// DELETE USER
await User.findByIdAndDelete(userId);

// FIND WITH SELECTION (exclude password)
const user = await User.findById(userId).select('-password');
```

---

## ⚠️ **Security Best Practices**

### **1. Never Store Plain Passwords**
❌ **Bad:**
```javascript
const user = new User({ password: 'myPassword123' });
```
✅ **Good:**
```javascript
const hashedPassword = await bcrypt.hash('myPassword123', 10);
const user = new User({ password: hashedPassword });
```

### **2. Never Send Passwords in Response**
❌ **Bad:**
```javascript
res.json({ user }); // Contains password field
```
✅ **Good:**
```javascript
res.json({ user: { id: user._id, username: user.username } });
// OR
const user = await User.findById(id).select('-password');
```

### **3. Use Same Error Message for Login**
❌ **Bad:**
```javascript
if (!user) return res.json({ message: 'Username not found' });
if (!isValid) return res.json({ message: 'Wrong password' });
```
✅ **Good:**
```javascript
// Both cases return same message (security)
if (!user) return res.json({ message: 'Invalid credentials' });
if (!isValid) return res.json({ message: 'Invalid credentials' });
```

### **4. Keep JWT Secret Safe**
❌ **Bad:**
```javascript
const token = jwt.sign(payload, 'mysecret');
```
✅ **Good:**
```javascript
const token = jwt.sign(payload, process.env.JWT_SECRET);
// Store in .env file, never commit to Git
```

### **5. Set Token Expiration**
❌ **Bad:**
```javascript
const token = jwt.sign(payload, secret); // Never expires
```
✅ **Good:**
```javascript
const token = jwt.sign(payload, secret, { expiresIn: '7d' });
```

---

## 📊 **HTTP Status Codes**

| Code | Meaning | When to Use |
|------|---------|-------------|
| 200 | OK | Successful GET, PUT, PATCH |
| 201 | Created | Successful POST (created resource) |
| 400 | Bad Request | Validation error, missing fields |
| 401 | Unauthorized | Invalid credentials, missing/invalid token |
| 403 | Forbidden | Valid token but no permission |
| 404 | Not Found | Resource doesn't exist |
| 500 | Server Error | Unexpected error on server |

---

## 🧪 **Testing Commands (PowerShell)**

```powershell
# Health Check
Invoke-RestMethod http://localhost:3000/

# Register
$body = '{"username":"john","password":"pass123"}' | ConvertFrom-Json | ConvertTo-Json
Invoke-RestMethod -Uri http://localhost:3000/api/users/register -Method POST -ContentType "application/json" -Body $body

# Login
$response = Invoke-RestMethod -Uri http://localhost:3000/api/users/login -Method POST -ContentType "application/json" -Body $body
$token = $response.token

# Get Profile
Invoke-RestMethod -Uri http://localhost:3000/api/users/profile -Headers @{Authorization="Bearer $token"}
```

---

## 📝 **Environment Variables (.env)**

```env
# Database
MONGODB_URI=mongodb://localhost:27017/mydb

# JWT
JWT_SECRET=super-secret-key-change-in-production

# Server
PORT=3000
NODE_ENV=development
```

**Remember:** 
- Never commit `.env` to Git
- Add `.env` to `.gitignore`
- Use different secrets for development and production

---

## 🎓 **Key Takeaways**

1. **Hashing ≠ Encryption**
   - Hashing: One-way (can't reverse)
   - Encryption: Two-way (can decrypt)

2. **JWT is NOT Encryption**
   - Anyone can decode a JWT (try jwt.io)
   - Never put sensitive data in JWT
   - Security comes from signature verification

3. **Middleware Runs in Order**
   ```javascript
   app.use(middleware1);  // Runs first
   app.use(middleware2);  // Runs second
   app.get('/route', middleware3, handler); // middleware3, then handler
   ```

4. **Always Validate Input**
   - Check if fields exist
   - Check data types
   - Check length/format
   - Sanitize to prevent injection

5. **Handle Errors Gracefully**
   - Use try-catch blocks
   - Send meaningful error messages
   - Log errors for debugging
   - Don't expose sensitive info in errors

---

Happy learning! 🚀
