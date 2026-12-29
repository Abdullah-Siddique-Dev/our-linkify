import winston from 'winston';

// ==========================================
// 📝 WINSTON LOGGER CONFIGURATION
// ==========================================
// Advanced logging system for production applications
// Replaces console.log() with structured, persistent logs

// ==========================================
// CUSTOM LOG FORMAT
// ==========================================
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

// ==========================================
// CONSOLE FORMAT (Development)
// ==========================================
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let msg = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(meta).length > 0) {
      msg += ` ${JSON.stringify(meta)}`;
    }
    return msg;
  })
);

// ==========================================
// CREATE LOGGER INSTANCE
// ==========================================
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: { 
    service: 'backend-api',
    environment: process.env.NODE_ENV || 'development'
  },
  
  transports: [
    // ERROR LOGS - Critical failures only
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    
    // WARNING LOGS - Potential issues
    new winston.transports.File({
      filename: 'logs/warn.log',
      level: 'warn',
      maxsize: 5242880,
      maxFiles: 3,
    }),
    
    // COMBINED LOGS - Everything
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 5242880,
      maxFiles: 5,
    }),
  ],
});

// ==========================================
// CONSOLE OUTPUT (Development Only)
// ==========================================
if (process.env.NODE_ENV !== 'production') {
  logger.add(
    new winston.transports.Console({
      format: consoleFormat,
    })
  );
}

// ==========================================
// HTTP REQUEST LOGGER (Morgan Integration)
// ==========================================
logger.stream = {
  write: (message) => {
    logger.info(message.trim());
  },
};

// ==========================================
// USAGE EXAMPLES
// ==========================================
// logger.error('Database connection failed', { error: err.message });
// logger.warn('Deprecated API endpoint used', { endpoint: '/old-api' });
// logger.info('User logged in', { userId: user._id });
// logger.http('GET /api/users', { statusCode: 200 });
// logger.debug('Processing payment', { amount: 100, currency: 'USD' });

export default logger;
