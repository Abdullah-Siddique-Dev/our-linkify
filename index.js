import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import userRoutes from './routes/users.js';
import postRoutes from "./routes/posts.js"

// Load environment variables from .env file
dotenv.config();

// Create Express application
const app = express();
const PORT = process.env.PORT || 3000;


// ==========================================
// 🔧 MIDDLEWARE SETUP
// ==========================================

// 1. CORS - Allows requests from different origins (frontend on different port)
app.use(cors());

// 2. JSON Parser - Parses incoming JSON requests
// Without this, req.body would be undefined
app.use(express.json());

// 3. URL Encoded Parser - Parses form data
app.use(express.urlencoded({ extended: true }));

app.use("/api/posts", postRoutes)

// ==========================================
// 🗄️ DATABASE CONNECTION
// ==========================================

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB successfully');
    console.log('📊 Database:', mongoose.connection.name);
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1); // Exit if database connection fails
  });

// ==========================================
// 🛣️ ROUTES
// ==========================================

// Health check route - Test if server is running
app.get('/', (req, res) => {
  res.json({ 
    success: true,
    message: 'API is running',
    timestamp: new Date().toISOString()
  });
});

// User routes - All routes starting with /api/users
app.use('/api/users', userRoutes);

// 404 handler - Catch all unmatched routes
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// ==========================================
// 🚀 START SERVER
// ==========================================

app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
});
