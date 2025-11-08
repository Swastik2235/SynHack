import redisClient from '../config/redis.js';
import logger from '../utils/logger.js';

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  prefix?: string;
}

class CacheService {
  private defaultTTL = 300; // 5 minutes default
  private isRedisAvailable = false;

  /**
   * Initialize cache service and check Redis availability
   */
  async initialize(): Promise<void> {
    try {
      if (redisClient.isOpen) {
        this.isRedisAvailable = true;
        logger.info('Cache service initialized with Redis');
      } else {
        logger.warn('Redis not available - caching disabled');
      }
    } catch (error) {
      logger.error('Failed to initialize cache service', { error });
      this.isRedisAvailable = false;
    }
  }

  /**
   * Check if Redis is available
   */
  isAvailable(): boolean {
    return this.isRedisAvailable && redisClient.isOpen;
  }

  /**
   * Generate cache key with optional prefix
   */
  private generateKey(key: string, prefix?: string): string {
    return prefix ? `${prefix}:${key}` : key;
  }

  /**
   * Get value from cache
   */
  async get<T>(key: string, options: CacheOptions = {}): Promise<T | null> {
    if (!this.isAvailable()) {
      return null;
    }

    try {
      const cacheKey = this.generateKey(key, options.prefix);
      const value = await redisClient.get(cacheKey);

      if (value) {
        logger.debug('Cache hit', { key: cacheKey });
        return JSON.parse(value) as T;
      }

      logger.debug('Cache miss', { key: cacheKey });
      return null;
    } catch (error) {
      logger.error('Cache get error', { key, error });
      return null;
    }
  }

  /**
   * Set value in cache
   */
  async set(key: string, value: any, options: CacheOptions = {}): Promise<boolean> {
    if (!this.isAvailable()) {
      return false;
    }

    try {
      const cacheKey = this.generateKey(key, options.prefix);
      const ttl = options.ttl || this.defaultTTL;
      const serialized = JSON.stringify(value);

      await redisClient.setEx(cacheKey, ttl, serialized);
      logger.debug('Cache set', { key: cacheKey, ttl });
      return true;
    } catch (error) {
      logger.error('Cache set error', { key, error });
      return false;
    }
  }

  /**
   * Delete value from cache
   */
  async delete(key: string, options: CacheOptions = {}): Promise<boolean> {
    if (!this.isAvailable()) {
      return false;
    }

    try {
      const cacheKey = this.generateKey(key, options.prefix);
      await redisClient.del(cacheKey);
      logger.debug('Cache delete', { key: cacheKey });
      return true;
    } catch (error) {
      logger.error('Cache delete error', { key, error });
      return false;
    }
  }

  /**
   * Delete multiple keys matching a pattern
   */
  async deletePattern(pattern: string, options: CacheOptions = {}): Promise<number> {
    if (!this.isAvailable()) {
      return 0;
    }

    try {
      const searchPattern = this.generateKey(pattern, options.prefix);
      const keys = await redisClient.keys(searchPattern);

      if (keys.length === 0) {
        return 0;
      }

      await redisClient.del(keys);
      logger.debug('Cache pattern delete', { pattern: searchPattern, count: keys.length });
      return keys.length;
    } catch (error) {
      logger.error('Cache pattern delete error', { pattern, error });
      return 0;
    }
  }

  /**
   * Check if key exists in cache
   */
  async exists(key: string, options: CacheOptions = {}): Promise<boolean> {
    if (!this.isAvailable()) {
      return false;
    }

    try {
      const cacheKey = this.generateKey(key, options.prefix);
      const exists = await redisClient.exists(cacheKey);
      return exists === 1;
    } catch (error) {
      logger.error('Cache exists error', { key, error });
      return false;
    }
  }

  /**
   * Get or set pattern - fetch from cache or execute function and cache result
   */
  async getOrSet<T>(
    key: string,
    fetchFunction: () => Promise<T>,
    options: CacheOptions = {}
  ): Promise<T> {
    // Try to get from cache first
    const cached = await this.get<T>(key, options);
    if (cached !== null) {
      return cached;
    }

    // Execute fetch function
    const value = await fetchFunction();

    // Cache the result
    await this.set(key, value, options);

    return value;
  }

  /**
   * Increment a counter in cache
   */
  async increment(key: string, options: CacheOptions = {}): Promise<number> {
    if (!this.isAvailable()) {
      return 0;
    }

    try {
      const cacheKey = this.generateKey(key, options.prefix);
      const value = await redisClient.incr(cacheKey);

      // Set expiry if TTL is provided
      if (options.ttl) {
        await redisClient.expire(cacheKey, options.ttl);
      }

      return value;
    } catch (error) {
      logger.error('Cache increment error', { key, error });
      return 0;
    }
  }

  /**
   * Decrement a counter in cache
   */
  async decrement(key: string, options: CacheOptions = {}): Promise<number> {
    if (!this.isAvailable()) {
      return 0;
    }

    try {
      const cacheKey = this.generateKey(key, options.prefix);
      const value = await redisClient.decr(cacheKey);

      // Set expiry if TTL is provided
      if (options.ttl) {
        await redisClient.expire(cacheKey, options.ttl);
      }

      return value;
    } catch (error) {
      logger.error('Cache decrement error', { key, error });
      return 0;
    }
  }

  /**
   * Clear all cache (use with caution)
   */
  async clear(): Promise<boolean> {
    if (!this.isAvailable()) {
      return false;
    }

    try {
      await redisClient.flushDb();
      logger.info('Cache cleared');
      return true;
    } catch (error) {
      logger.error('Cache clear error', { error });
      return false;
    }
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<any> {
    if (!this.isAvailable()) {
      return {
        available: false,
        message: 'Redis not available',
      };
    }

    try {
      const info = await redisClient.info('stats');
      const dbSize = await redisClient.dbSize();

      return {
        available: true,
        dbSize,
        info,
      };
    } catch (error) {
      logger.error('Cache stats error', { error });
      return {
        available: false,
        error: 'Failed to get cache stats',
      };
    }
  }
}

export default new CacheService();
