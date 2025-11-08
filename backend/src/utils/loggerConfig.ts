/**
 * Logger configuration and utilities
 */

import logger from './logger.js';

export interface LogContext {
  correlationId?: string;
  userId?: string;
  userRole?: string;
  ipAddress?: string;
  userAgent?: string;
  [key: string]: any;
}

/**
 * Create a child logger with context
 */
export function createContextLogger(context: LogContext) {
  return {
    debug: (message: string, meta?: any) => {
      logger.debug(message, { ...context, ...meta });
    },
    info: (message: string, meta?: any) => {
      logger.info(message, { ...context, ...meta });
    },
    warn: (message: string, meta?: any) => {
      logger.warn(message, { ...context, ...meta });
    },
    error: (message: string, meta?: any) => {
      logger.error(message, { ...context, ...meta });
    },
    http: (message: string, meta?: any) => {
      logger.http(message, { ...context, ...meta });
    },
  };
}

/**
 * Log performance metrics
 */
export function logPerformance(
  operation: string,
  durationMs: number,
  context?: LogContext
) {
  const level = durationMs > 1000 ? 'warn' : 'debug';
  
  logger.log(level, 'Performance metric', {
    operation,
    duration: `${durationMs}ms`,
    ...context,
  });
}

/**
 * Log database query performance
 */
export function logDatabaseQuery(
  query: string,
  durationMs: number,
  context?: LogContext
) {
  const level = durationMs > 500 ? 'warn' : 'debug';
  
  logger.log(level, 'Database query', {
    query: query.substring(0, 200), // Truncate long queries
    duration: `${durationMs}ms`,
    ...context,
  });
}

/**
 * Log external API call
 */
export function logExternalApiCall(
  service: string,
  endpoint: string,
  method: string,
  statusCode: number,
  durationMs: number,
  context?: LogContext
) {
  const level = statusCode >= 400 ? 'error' : statusCode >= 300 ? 'warn' : 'info';
  
  logger.log(level, 'External API call', {
    service,
    endpoint,
    method,
    statusCode,
    duration: `${durationMs}ms`,
    ...context,
  });
}

/**
 * Log security event
 */
export function logSecurityEvent(
  event: string,
  severity: 'low' | 'medium' | 'high' | 'critical',
  details: any,
  context?: LogContext
) {
  const level = severity === 'critical' || severity === 'high' ? 'error' : 'warn';
  
  logger.log(level, 'Security event', {
    event,
    severity,
    details,
    ...context,
  });
}

/**
 * Log business event
 */
export function logBusinessEvent(
  event: string,
  details: any,
  context?: LogContext
) {
  logger.info('Business event', {
    event,
    details,
    ...context,
  });
}

/**
 * Create a performance timer
 */
export function createPerformanceTimer(operation: string, context?: LogContext) {
  const startTime = Date.now();
  
  return {
    end: () => {
      const duration = Date.now() - startTime;
      logPerformance(operation, duration, context);
      return duration;
    },
  };
}

/**
 * Wrap async function with performance logging
 */
export function withPerformanceLogging<T>(
  operation: string,
  fn: () => Promise<T>,
  context?: LogContext
): Promise<T> {
  const timer = createPerformanceTimer(operation, context);
  
  return fn().finally(() => {
    timer.end();
  });
}

/**
 * Log error with full context
 */
export function logErrorWithContext(
  error: Error,
  operation: string,
  context?: LogContext
) {
  logger.error(`Error in ${operation}`, {
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack,
    },
    operation,
    ...context,
  });
}

/**
 * Sanitize sensitive data from logs
 */
export function sanitizeLogData(data: any): any {
  if (!data || typeof data !== 'object') {
    return data;
  }

  const sensitiveFields = [
    'password',
    'token',
    'accessToken',
    'refreshToken',
    'apiKey',
    'secret',
    'creditCard',
    'ssn',
    'pin',
  ];

  const sanitized = { ...data };

  for (const field of sensitiveFields) {
    if (field in sanitized) {
      sanitized[field] = '***REDACTED***';
    }
  }

  // Recursively sanitize nested objects
  for (const key in sanitized) {
    if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      sanitized[key] = sanitizeLogData(sanitized[key]);
    }
  }

  return sanitized;
}

/**
 * Format log message with correlation ID
 */
export function formatLogMessage(message: string, correlationId?: string): string {
  return correlationId ? `[${correlationId}] ${message}` : message;
}

export default {
  createContextLogger,
  logPerformance,
  logDatabaseQuery,
  logExternalApiCall,
  logSecurityEvent,
  logBusinessEvent,
  createPerformanceTimer,
  withPerformanceLogging,
  logErrorWithContext,
  sanitizeLogData,
  formatLogMessage,
};
