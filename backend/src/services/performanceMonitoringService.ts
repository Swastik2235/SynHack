import cacheService from './cacheService.js';
import logger from '../utils/logger.js';

export interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: Date;
  tags?: Record<string, string>;
}

export interface RequestMetrics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageResponseTime: number;
  slowestEndpoint: string;
  fastestEndpoint: string;
}

export interface CacheMetrics {
  hits: number;
  misses: number;
  hitRate: number;
  totalKeys: number;
}

export interface DatabaseMetrics {
  activeConnections: number;
  totalQueries: number;
  slowQueries: number;
  averageQueryTime: number;
}

class PerformanceMonitoringService {
  private metricsPrefix = 'metrics';
  private metricsRetention = 3600; // 1 hour

  /**
   * Record a performance metric
   */
  async recordMetric(metric: PerformanceMetric): Promise<void> {
    try {
      const key = `${this.metricsPrefix}:${metric.name}:${Date.now()}`;
      await cacheService.set(key, metric, {
        ttl: this.metricsRetention,
        prefix: 'perf',
      });

      logger.debug('Performance metric recorded', { metric });
    } catch (error) {
      logger.error('Failed to record performance metric', { metric, error });
    }
  }

  /**
   * Record API request metrics
   */
  async recordRequest(
    endpoint: string,
    method: string,
    statusCode: number,
    responseTime: number
  ): Promise<void> {
    try {
      const timestamp = Date.now();
      const key = `request:${endpoint}:${method}:${timestamp}`;

      await cacheService.set(
        key,
        {
          endpoint,
          method,
          statusCode,
          responseTime,
          timestamp: new Date(),
        },
        {
          ttl: this.metricsRetention,
          prefix: this.metricsPrefix,
        }
      );

      // Increment counters
      await cacheService.increment(`${this.metricsPrefix}:requests:total`, {
        ttl: this.metricsRetention,
      });

      if (statusCode >= 200 && statusCode < 400) {
        await cacheService.increment(`${this.metricsPrefix}:requests:success`, {
          ttl: this.metricsRetention,
        });
      } else {
        await cacheService.increment(`${this.metricsPrefix}:requests:failed`, {
          ttl: this.metricsRetention,
        });
      }

      // Track slow requests (> 1 second)
      if (responseTime > 1000) {
        await cacheService.increment(`${this.metricsPrefix}:requests:slow`, {
          ttl: this.metricsRetention,
        });

        logger.warn('Slow request detected', {
          endpoint,
          method,
          responseTime,
          statusCode,
        });
      }
    } catch (error) {
      logger.error('Failed to record request metrics', { endpoint, method, error });
    }
  }

  /**
   * Record cache hit/miss
   */
  async recordCacheHit(hit: boolean): Promise<void> {
    try {
      const key = hit
        ? `${this.metricsPrefix}:cache:hits`
        : `${this.metricsPrefix}:cache:misses`;

      await cacheService.increment(key, {
        ttl: this.metricsRetention,
      });
    } catch (error) {
      logger.error('Failed to record cache metric', { hit, error });
    }
  }

  /**
   * Record database query metrics
   */
  async recordDatabaseQuery(
    query: string,
    executionTime: number,
    success: boolean
  ): Promise<void> {
    try {
      await cacheService.increment(`${this.metricsPrefix}:db:queries:total`, {
        ttl: this.metricsRetention,
      });

      if (success) {
        await cacheService.increment(`${this.metricsPrefix}:db:queries:success`, {
          ttl: this.metricsRetention,
        });
      } else {
        await cacheService.increment(`${this.metricsPrefix}:db:queries:failed`, {
          ttl: this.metricsRetention,
        });
      }

      // Track slow queries (> 500ms)
      if (executionTime > 500) {
        await cacheService.increment(`${this.metricsPrefix}:db:queries:slow`, {
          ttl: this.metricsRetention,
        });

        logger.warn('Slow database query detected', {
          query: query.substring(0, 100),
          executionTime,
        });
      }
    } catch (error) {
      logger.error('Failed to record database query metrics', { error });
    }
  }

  /**
   * Get request metrics summary
   */
  async getRequestMetrics(): Promise<RequestMetrics | null> {
    try {
      const total = await cacheService.get<number>(
        `${this.metricsPrefix}:requests:total`
      );
      const success = await cacheService.get<number>(
        `${this.metricsPrefix}:requests:success`
      );
      const failed = await cacheService.get<number>(
        `${this.metricsPrefix}:requests:failed`
      );

      if (!total) {
        return null;
      }

      return {
        totalRequests: total || 0,
        successfulRequests: success || 0,
        failedRequests: failed || 0,
        averageResponseTime: 0, // Would need more complex tracking
        slowestEndpoint: 'N/A',
        fastestEndpoint: 'N/A',
      };
    } catch (error) {
      logger.error('Failed to get request metrics', { error });
      return null;
    }
  }

  /**
   * Get cache metrics summary
   */
  async getCacheMetrics(): Promise<CacheMetrics | null> {
    try {
      const hits = (await cacheService.get<number>(
        `${this.metricsPrefix}:cache:hits`
      )) || 0;
      const misses = (await cacheService.get<number>(
        `${this.metricsPrefix}:cache:misses`
      )) || 0;

      const total = hits + misses;
      const hitRate = total > 0 ? (hits / total) * 100 : 0;

      const stats = await cacheService.getStats();

      return {
        hits,
        misses,
        hitRate: Math.round(hitRate * 100) / 100,
        totalKeys: stats.dbSize || 0,
      };
    } catch (error) {
      logger.error('Failed to get cache metrics', { error });
      return null;
    }
  }

  /**
   * Get database metrics summary
   */
  async getDatabaseMetrics(): Promise<DatabaseMetrics | null> {
    try {
      const totalQueries = (await cacheService.get<number>(
        `${this.metricsPrefix}:db:queries:total`
      )) || 0;
      const slowQueries = (await cacheService.get<number>(
        `${this.metricsPrefix}:db:queries:slow`
      )) || 0;

      return {
        activeConnections: 0, // Would need database-specific tracking
        totalQueries,
        slowQueries,
        averageQueryTime: 0, // Would need more complex tracking
      };
    } catch (error) {
      logger.error('Failed to get database metrics', { error });
      return null;
    }
  }

  /**
   * Get all performance metrics
   */
  async getAllMetrics(): Promise<{
    requests: RequestMetrics | null;
    cache: CacheMetrics | null;
    database: DatabaseMetrics | null;
  }> {
    const [requests, cache, database] = await Promise.all([
      this.getRequestMetrics(),
      this.getCacheMetrics(),
      this.getDatabaseMetrics(),
    ]);

    return {
      requests,
      cache,
      database,
    };
  }

  /**
   * Clear all metrics
   */
  async clearMetrics(): Promise<void> {
    try {
      await cacheService.deletePattern(`${this.metricsPrefix}:*`);
      logger.info('Performance metrics cleared');
    } catch (error) {
      logger.error('Failed to clear metrics', { error });
    }
  }
}

export default new PerformanceMonitoringService();
