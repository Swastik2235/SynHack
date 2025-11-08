import { Request, Response, NextFunction } from 'express';
import performanceMonitoringService from '../services/performanceMonitoringService.js';
import logger from '../utils/logger.js';

/**
 * Middleware to track request performance metrics
 */
export const trackPerformance = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();

  // Store original end function
  const originalEnd = res.end;

  // Override end function to capture metrics
  res.end = function (this: Response, ...args: any[]): Response {
    const responseTime = Date.now() - startTime;
    const endpoint = req.route?.path || req.path;
    const method = req.method;
    const statusCode = res.statusCode;

    // Record metrics asynchronously (don't block response)
    performanceMonitoringService
      .recordRequest(endpoint, method, statusCode, responseTime)
      .catch((error) => {
        logger.error('Failed to record performance metrics', { error });
      });

    // Call original end function
    return originalEnd.apply(this, args as any);
  };

  next();
};

/**
 * Middleware to add performance headers to response
 */
export const addPerformanceHeaders = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const startTime = Date.now();

  // Store original send function
  const originalSend = res.send;

  // Override send function to add headers
  res.send = function (body: any) {
    const responseTime = Date.now() - startTime;

    // Add performance headers
    res.setHeader('X-Response-Time', `${responseTime}ms`);
    res.setHeader('X-Request-ID', req.headers['x-request-id'] || 'unknown');

    // Call original send function
    return originalSend.call(this, body);
  };

  next();
};

/**
 * Middleware to warn about slow requests
 */
export const warnSlowRequests = (threshold: number = 2000) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const startTime = Date.now();

    // Store original end function
    const originalEnd = res.end;

    // Override end function to check response time
    res.end = function (this: Response, ...args: any[]): Response {
      const responseTime = Date.now() - startTime;

      if (responseTime > threshold) {
        logger.warn('Slow request detected', {
          method: req.method,
          path: req.path,
          responseTime,
          statusCode: res.statusCode,
          requestId: req.headers['x-request-id'],
        });
      }

      // Call original end function
      return originalEnd.apply(this, args as any);
    };

    next();
  };
};

/**
 * Middleware to track database query performance
 */
export const trackDatabasePerformance = () => {
  return (_req: Request, _res: Response, next: NextFunction) => {
    // This would be integrated with Sequelize hooks
    // For now, just pass through
    next();
  };
};
