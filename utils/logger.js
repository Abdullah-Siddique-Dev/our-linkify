import winston from 'winston';

// ==========================================
// 📝 WINSTON LOGGER - Simple Explanation
// ==========================================
// Winston = Professional logging system
// Instead of console.log(), we use winston
// Benefits:
// - Save logs to files
// - Different log levels (info, error, warn)
// - Timestamps automatically
// - Better debugging

// ==========================================
// LOG LEVELS (Priority Order)
// ==========================================
// error   → Something broke! 🔴
// warn    → Warning, be careful! ⚠️
// info    → Normal information ℹ️
// http    → HTTP requests 🌐
// debug   → Detailed debugging info 🐛

const logger = winston.createLogger({
  
  // Set minimum level to show
  level: 'info',  // Shows: error, warn, info (hides: http, debug)
  
  // Format: How logs should look
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),  // Add timestamp
    winston.format.errors({ stack: true }),  // Show full error stack
    winston.format.json()  // Save as JSON format
  ),
  
  // Where to save logs
  transports: [
    
    // 1. ERROR LOG FILE - Only errors
    new winston.transports.File({ 
      filename: 'logs/error.log',  // Save to logs/error.log
      level: 'error'  // Only save errors here
    }),
    
    // 2. COMBINED LOG FILE - Everything
    new winston.transports.File({ 
      filename: 'logs/combined.log'  // Save all logs here
    }),
  ],
});

// ==========================================
// CONSOLE LOGGING (Development Only)
// ==========================================
// In development, also show logs in terminal
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),  // Color the output
      winston.format.simple()  // Simple readable format
    )
  }));
}

export default logger;
