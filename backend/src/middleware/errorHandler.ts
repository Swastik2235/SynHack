import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger.js';
import { AppError, isOperationalError } from '../utils/errors.js';
import { getUserFriendlyMessage, sanitizeErrorDetails } from '../utils/errorMessages.js';
import { trackErrorMiddleware } from '../utils/errorTracking.js';

export interface ApiError extends Error {
  statusCode?: number;
  code?: string;
  details?: any;
  isOperational?: boolean;
}

/**
 * Global error handling middleware
 */
export const errorHandler = (
  err: ApiError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Log error with correlation ID
  const correlationId = (req.headers['x-request-id'] || req.headers['x-correlation-id'] || 'unknown') as string;
  const userId = (req as any).user?.id;
  
  logger.error('Error occurred', {
    correlationId,
    error: {
      name: err.name,
      message: err.message,
      code: err.code,
      statusCode: err.statusCode,
      stack: err.stack,
      details: err.details,
    },
    request: {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      userId,
    },
  });

  // Track error for monitoring
  trackErrorMiddleware(err, req.originalUrl, userId, correlationId);

  // Default error response
  let statusCode = err.statusCode || 500;
  let errorCode = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred';

  // Handle specific error types with user-friendly messages
  if (err.name === 'ValidationError') {
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    message = 'The information you provided is invalid. Please check your input and try again.';
  } else if (err.name === 'SequelizeValidationError') {
    statusCode = 400;
    errorCode = 'DATABASE_VALIDATION_ERROR';
    message = 'The data could not be saved due to validation errors. Please check your input.';
    // Extract validation errors for details
    if ((err as any).errors && Array.isArray((err as any).errors)) {
      err.details = (err as any).errors.map((e: any) => ({
        field: e.path,
        message: e.message,
        value: e.value,
      }));
    }
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    errorCode = 'DUPLICATE_ENTRY';
    message = 'This record already exists. Please use a different value.';
    // Extract which field caused the conflict
    if ((err as any).fields) {
      err.details = { fields: (err as any).fields };
    }
  } else if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400;
    errorCode = 'FOREIGN_KEY_CONSTRAINT';
    message = 'The referenced resource does not exist. Please check your input.';
  } else if (err.name === 'SequelizeDatabaseError') {
    statusCode = 500;
    errorCode = 'DATABASE_ERROR';
    message = 'A database error occurred. Please try again later.';
  } else if (err.name === 'SequelizeConnectionError') {
    statusCode = 503;
    errorCode = 'DATABASE_CONNECTION_ERROR';
    message = 'Unable to connect to the database. Please try again later.';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    errorCode = 'INVALID_TOKEN';
    message = 'Your authentication token is invalid. Please log in again.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    errorCode = 'TOKEN_EXPIRED';
    message = 'Your session has expired. Please log in again.';
  } else if (err.name === 'MulterError') {
    statusCode = 400;
    errorCode = 'FILE_UPLOAD_ERROR';
    message = 'File upload failed. Please check the file size and format.';
    if ((err as any).code === 'LIMIT_FILE_SIZE') {
      message = 'The file is too large. Please upload a smaller file.';
    } else if ((err as any).code === 'LIMIT_FILE_COUNT') {
      message = 'Too many files. Please upload fewer files.';
    } else if ((err as any).code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected file field. Please check your upload.';
    }
  }

  // Check if error is operational
  const operational = err instanceof AppError ? err.isOperational : isOperationalError(err);
  
  // Log critical non-operational errors
  if (!operational) {
    logger.error('Non-operational error detected - potential bug!', {
      error: err,
      correlationId,
    });
  }

  // Get user-friendly message if available
  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction && statusCode >= 500) {
    // Use user-friendly message for server errors in production
    message = getUserFriendlyMessage(errorCode, err.details);
  }

  // Sanitize error details for production
  const sanitizedDetails = sanitizeErrorDetails(err.details, isProduction);

  res.status(statusCode).json({
    success: false,
    error: {
      code: errorCode,
      message,
      details: isProduction ? sanitizedDetails : err.details,
      timestamp: new Date(),
      correlationId,
    },
  });
};

/**
 * 404 Not Found handler
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'The requested resource was not found',
      path: req.originalUrl,
      method: req.method,
      timestamp: new Date(),
      requestId: req.headers['x-request-id'] || 'unknown',
    },
  });
};

/**
 * Async error wrapper for route handlers
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};