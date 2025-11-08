import { Request, Response, NextFunction } from 'express';
import cacheService from '../services/cacheService.js';
import performanceMonitoringService from '../services/performanceMonitoringService.js';
import logger from '../utils/logger.js';

export interface CacheMiddlewareOptions {
  ttl?: number; // Time to live in seconds
  keyGenerator?: (req: Request) => string;
  condition?: (req: Request) => boolean;
  invalidateOn?: string[]; // HTTP methods that should invalidate cache
}

/**
 * Generate default cache key from request
 */
const defaultKeyGenerator = (req: Request): string => {
  const userId = req.user?.userId || 'anonymous';
  const role = req.user?.role || 'guest';
  const path = req.path;
  const query = JSON.stringify(req.query);

  return `api:${role}:${userId}:${path}:${query}`;
};

/**
 * Middleware to cache API responses
 */
export const cacheResponse = (options: CacheMiddlewareOptions = {}) => {
  const {
    ttl = 300, // 5 minutes default
    keyGenerator = defaultKeyGenerator,
    condition = () => true,
    invalidateOn = ['POST', 'PUT', 'PATCH', 'DELETE'],
  } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    // Skip caching if condition is not met
    if (!condition(req)) {
      return next();
    }

    // Skip caching for non-GET requests
    if (req.method !== 'GET') {
      // Invalidate cache for write operations
      if (invalidateOn.includes(req.method)) {
        const cacheKey = keyGenerator(req);
        const pattern = cacheKey.split(':').slice(0, -1).join(':') + ':*';
        await cacheService.deletePattern(pattern);
        logger.debug('Cache invalidated', { pattern, method: req.method });
      }
      return next();
    }

    try {
      const cacheKey = keyGenerator(req);

      // Try to get from cache
      const cachedResponse = await cacheService.get<any>(cacheKey);

      if (cachedResponse) {
        // Record cache hit
        await performanceMonitoringService.recordCacheHit(true);

        logger.debug('Cache hit - serving from cache', { key: cacheKey });

        return res.status(200).json({
          ...cachedResponse,
          cached: true,
          cachedAt: new Date(),
        });
      }

      // Record cache miss
      await performanceMonitoringService.recordCacheHit(false);

      // Store original json method
      const originalJson = res.json.bind(res);

      // Override json method to cache response
      res.json = function (body: any) {
        // Only cache successful responses
        if (res.statusCode >= 200 && res.statusCode < 300) {
          cacheService.set(cacheKey, body, { ttl }).catch((error) => {
            logger.error('Failed to cache response', { key: cacheKey, error });
          });
        }

        return originalJson(body);
      };

      next();
    } catch (error) {
      logger.error('Cache middleware error', { error });
      next();
    }
  };
};

/**
 * Middleware to cache complaint list responses
 */
export const cacheComplaintList = cacheResponse({
  ttl: 60, // 1 minute for frequently changing data
  keyGenerator: (req) => {
    const userId = req.user?.userId || 'anonymous';
    const role = req.user?.role || 'guest';
    const filters = JSON.stringify(req.query);
    return `complaints:list:${role}:${userId}:${filters}`;
  },
  condition: (req) => req.method === 'GET',
});

/**
 * Middleware to cache complaint details
 */
export const cacheComplaintDetails = cacheResponse({
  ttl: 120, // 2 minutes
  keyGenerator: (req) => {
    const complaintId = req.params.id;
    return `complaints:details:${complaintId}`;
  },
  condition: (req) => req.method === 'GET' && !!req.params.id,
});

/**
 * Middleware to cache complaint statistics
 */
export const cacheComplaintStats = cacheResponse({
  ttl: 300, // 5 minutes
  keyGenerator: (req) => {
    const userId = req.user?.userId || 'anonymous';
    const role = req.user?.role || 'guest';
    return `complaints:stats:${role}:${userId}`;
  },
  condition: (req) => req.method === 'GET',
});

/**
 * Middleware to cache user profile
 */
export const cacheUserProfile = cacheResponse({
  ttl: 600, // 10 minutes
  keyGenerator: (req) => {
    const userId = req.user?.userId || req.params.id;
    return `users:profile:${userId}`;
  },
  condition: (req) => req.method === 'GET',
});

/**
 * Middleware to invalidate complaint cache
 */
export const invalidateComplaintCache = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const complaintId = req.params.id;

    if (complaintId) {
      // Invalidate specific complaint cache
      await cacheService.delete(`complaints:details:${complaintId}`);

      // Invalidate complaint lists
      await cacheService.deletePattern('complaints:list:*');

      // Invalidate stats
      await cacheService.deletePattern('complaints:stats:*');

      logger.debug('Complaint cache invalidated', { complaintId });
    }

    next();
  } catch (error) {
    logger.error('Failed to invalidate complaint cache', { error });
    next();
  }
};

/**
 * Middleware to invalidate user cache
 */
export const invalidateUserCache = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.params.id || req.user?.userId;

    if (userId) {
      await cacheService.delete(`users:profile:${userId}`);
      logger.debug('User cache invalidated', { userId });
    }

    next();
  } catch (error) {
    logger.error('Failed to invalidate user cache', { error });
    next();
  }
};
