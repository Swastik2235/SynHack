import express from 'express';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import errorTracker from '../utils/errorTracking.js';
import logger from '../utils/logger.js';
import performanceMonitoringService from '../services/performanceMonitoringService.js';
import cacheService from '../services/cacheService.js';
import sequelize from '../config/database.js';

const router = express.Router();

/**
 * Get error metrics (admin only)
 */
router.get('/metrics/errors', authenticateToken, authorizeRoles('admin'), (_req, res) => {
  try {
    const metrics = errorTracker.getMetrics();
    
    res.json({
      success: true,
      data: {
        totalErrors: metrics.errorCount,
        errorRate: errorTracker.getErrorRate(),
        errorRateHigh: errorTracker.isErrorRateHigh(),
        errorsByType: Object.fromEntries(metrics.errorsByType),
        errorsByEndpoint: Object.fromEntries(metrics.errorsByEndpoint),
        mostCommonErrors: errorTracker.getMostCommonErrors(10),
        mostProblematicEndpoints: errorTracker.getMostProblematicEndpoints(10),
        recentErrors: metrics.lastErrors.slice(0, 20),
      },
    });
  } catch (error) {
    logger.error('Failed to get error metrics', { error });
    res.status(500).json({
      success: false,
      error: {
        code: 'METRICS_ERROR',
        message: 'Failed to retrieve error metrics',
      },
    });
  }
});

/**
 * Reset error metrics (admin only)
 */
router.post('/metrics/errors/reset', authenticateToken, authorizeRoles('admin'), (req, res) => {
  try {
    errorTracker.resetMetrics();
    
    logger.info('Error metrics reset by admin', {
      userId: (req as any).user?.id,
    });
    
    res.json({
      success: true,
      message: 'Error metrics reset successfully',
    });
  } catch (error) {
    logger.error('Failed to reset error metrics', { error });
    res.status(500).json({
      success: false,
      error: {
        code: 'METRICS_ERROR',
        message: 'Failed to reset error metrics',
      },
    });
  }
});

/**
 * Health check endpoint with detailed status
 */
router.get('/health', (_req, res) => {
  const errorRate = errorTracker.getErrorRate();
  const isHealthy = errorRate < 10; // Less than 10 errors per minute
  
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    errorRate: errorRate.toFixed(2),
    memory: {
      used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
    },
  });
});

/**
 * Performance metrics endpoint (admin only)
 */
router.get('/metrics/performance', authenticateToken, authorizeRoles('admin'), async (_req, res) => {
  try {
    const metrics = await performanceMonitoringService.getAllMetrics();

    res.json({
      success: true,
      data: metrics,
      timestamp: new Date(),
    });
  } catch (error) {
    logger.error('Failed to get performance metrics', { error });
    res.status(500).json({
      success: false,
      error: {
        code: 'PERFORMANCE_METRICS_ERROR',
        message: 'Failed to retrieve performance metrics',
      },
    });
  }
});

/**
 * Cache statistics endpoint (admin only)
 */
router.get('/metrics/cache', authenticateToken, authorizeRoles('admin'), async (_req, res) => {
  try {
    const stats = await cacheService.getStats();
    const metrics = await performanceMonitoringService.getCacheMetrics();

    res.json({
      success: true,
      data: {
        stats,
        metrics,
      },
      timestamp: new Date(),
    });
  } catch (error) {
    logger.error('Failed to get cache stats', { error });
    res.status(500).json({
      success: false,
      error: {
        code: 'CACHE_STATS_ERROR',
        message: 'Failed to retrieve cache statistics',
      },
    });
  }
});

/**
 * Clear cache endpoint (admin only)
 */
router.post('/cache/clear', authenticateToken, authorizeRoles('admin'), async (_req, res) => {
  try {
    await cacheService.clear();

    res.json({
      success: true,
      message: 'Cache cleared successfully',
      timestamp: new Date(),
    });
  } catch (error) {
    logger.error('Failed to clear cache', { error });
    res.status(500).json({
      success: false,
      error: {
        code: 'CACHE_CLEAR_ERROR',
        message: 'Failed to clear cache',
      },
    });
  }
});

/**
 * Database connection pool stats endpoint (admin only)
 */
router.get('/metrics/database', authenticateToken, authorizeRoles('admin'), async (_req, res) => {
  try {
    const pool = (sequelize.connectionManager as any).pool;
    const dbMetrics = await performanceMonitoringService.getDatabaseMetrics();

    if (!pool) {
      res.json({
        success: true,
        data: {
          message: 'Connection pool information not available',
          metrics: dbMetrics,
        },
        timestamp: new Date(),
      });
      return;
    }

    res.json({
      success: true,
      data: {
        pool: {
          size: pool.size || 0,
          available: pool.available || 0,
          using: pool.using || 0,
          waiting: pool.waiting || 0,
          maxConnections: pool.max || 0,
          minConnections: pool.min || 0,
        },
        metrics: dbMetrics,
        dialect: sequelize.getDialect(),
      },
      timestamp: new Date(),
    });
  } catch (error) {
    logger.error('Failed to get database stats', { error });
    res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_STATS_ERROR',
        message: 'Failed to retrieve database statistics',
      },
    });
  }
});

/**
 * System metrics endpoint (admin only)
 */
router.get('/metrics/system', authenticateToken, authorizeRoles('admin'), async (_req, res) => {
  try {
    const performanceMetrics = await performanceMonitoringService.getAllMetrics();
    const cacheStats = await cacheService.getStats();
    const pool = (sequelize.connectionManager as any).pool;

    const poolStats = pool
      ? {
          size: pool.size || 0,
          available: pool.available || 0,
          using: pool.using || 0,
          waiting: pool.waiting || 0,
        }
      : null;

    res.json({
      success: true,
      data: {
        system: {
          uptime: process.uptime(),
          memory: process.memoryUsage(),
          cpu: process.cpuUsage(),
        },
        performance: performanceMetrics,
        cache: cacheStats,
        database: {
          pool: poolStats,
          dialect: sequelize.getDialect(),
        },
        timestamp: new Date(),
      },
    });
  } catch (error) {
    logger.error('Failed to get system metrics', { error });
    res.status(500).json({
      success: false,
      error: {
        code: 'SYSTEM_METRICS_ERROR',
        message: 'Failed to retrieve system metrics',
      },
    });
  }
});

export default router;
