import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import sequelize from './config/database.js';
import redisClient from './config/redis.js';
import routes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { correlationIdMiddleware, requestLoggerMiddleware, slowRequestLogger } from './middleware/requestLogger.js';
import { setSecurityHeaders, preventParameterPollution, addRequestId } from './middleware/securityHeaders.js';
import { sanitizeBody, sanitizeQuery, preventSQLInjection } from './middleware/inputValidation.js';
import { trackPerformance, addPerformanceHeaders } from './middleware/performanceMiddleware.js';
import escalationScheduler from './utils/escalationScheduler.js';
import fileCleanupScheduler from './utils/fileCleanupScheduler.js';
import socketService from './services/socketService.js';
import cacheService from './services/cacheService.js';
import logger, { stream } from './utils/logger.js';

// Load environment variables
dotenv.config();

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 3001;

// Rate limiting
const limiter = rateLimit({
  windowMs: process.env.NODE_ENV === 'production' ? 15 * 60 * 1000 : 60 * 1000, // 15 min in prod, 1 min in dev
  max: process.env.NODE_ENV === 'production' ? 100 : 1000, // 100 in prod, 1000 in dev
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from this IP, please try again later',
      timestamp: new Date(),
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Auth-specific rate limiting (more restrictive)
const authLimiter = rateLimit({
  windowMs: process.env.NODE_ENV === 'production' ? 15 * 60 * 1000 : 10 * 1000, // 15 minutes in prod, 10 seconds in dev
  max: process.env.NODE_ENV === 'production' ? 5 : 20, // 5 attempts in prod, 20 in dev
  message: {
    success: false,
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts, please try again later',
      timestamp: new Date(),
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Security middleware (must be first)
app.use(setSecurityHeaders);
app.use(addRequestId);
app.use(helmet({
  contentSecurityPolicy: false, // We set our own CSP
  crossOriginEmbedderPolicy: false,
}));
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: process.env.CORS_CREDENTIALS === 'true',
}));

// Logging middleware
app.use(morgan('combined', { stream }));
app.use(correlationIdMiddleware);
app.use(requestLoggerMiddleware);
app.use(slowRequestLogger(2000)); // Log requests slower than 2 seconds

// Performance monitoring middleware
app.use(trackPerformance);
app.use(addPerformanceHeaders);

// Body parsing with size limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Input sanitization and validation
app.use(sanitizeBody);
app.use(sanitizeQuery);
app.use(preventParameterPollution);
app.use(preventSQLInjection);

// Serve static files for uploads
app.use('/uploads', express.static('uploads'));

// Apply rate limiting
app.use(limiter);
app.use('/api/v1/auth', authLimiter);

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    version: process.env.API_VERSION || 'v1',
  });
});

// API routes
app.use('/api/v1', routes);

// API info endpoint
app.get('/api/v1', (_req, res) => {
  res.json({
    message: 'VNIT Hostel Grievance System API',
    version: process.env.API_VERSION || 'v1',
    environment: process.env.NODE_ENV,
  });
});

// 404 handler
app.use('*', notFoundHandler);

// Global error handling middleware (must be last)
app.use(errorHandler);

// Initialize database and Redis connections
const initializeApp = async () => {
  try {
    // Test database connection
    await sequelize.authenticate();
    logger.info('Database connection established successfully');

    // Connect to Redis
    try {
      await redisClient.connect();
      logger.info('Redis connection established successfully');
      
      // Initialize cache service
      await cacheService.initialize();
      logger.info('Cache service initialized successfully');
    } catch (error) {
      logger.warn('Redis connection failed - continuing without Redis cache', { error });
    }

    // Initialize Socket.IO service
    socketService.initialize(server);
    logger.info('Socket.IO service initialized');

    // Start escalation scheduler
    escalationScheduler.start(5); // Check every 5 minutes
    logger.info('Escalation scheduler started');

    // Start file cleanup scheduler
    fileCleanupScheduler.start();
    logger.info('File cleanup scheduler started');

    // Start server
    server.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV}`);
      logger.info(`Health check: http://localhost:${PORT}/health`);
      logger.info(`Auth endpoints: http://localhost:${PORT}/api/v1/auth`);
      logger.info(`WebSocket server: ws://localhost:${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to initialize application', { error });
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 SIGTERM received, shutting down gracefully');
  escalationScheduler.stop();
  fileCleanupScheduler.stop();
  if (redisClient.isOpen) {
    await redisClient.disconnect();
  }
  await sequelize.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('🛑 SIGINT received, shutting down gracefully');
  escalationScheduler.stop();
  fileCleanupScheduler.stop();
  if (redisClient.isOpen) {
    await redisClient.disconnect();
  }
  await sequelize.close();
  process.exit(0);
});

initializeApp();