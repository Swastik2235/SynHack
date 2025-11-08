# Performance Optimization and Caching

This document describes the performance optimization and caching features implemented in the VNIT Hostel Grievance System backend.

## Overview

The system implements comprehensive performance optimization strategies including:
- Redis-based caching for frequently accessed data
- Database query optimization with connection pooling
- API response caching for read-heavy operations
- Performance monitoring and metrics collection
- Database indexing for common query patterns

## Features

### 1. Redis Caching Service

**Location**: `backend/src/services/cacheService.ts`

A comprehensive caching layer that provides:
- Key-value caching with TTL (Time To Live)
- Pattern-based cache invalidation
- Cache hit/miss tracking
- Get-or-set pattern for simplified caching
- Counter operations (increment/decrement)
- Cache statistics and monitoring

**Usage Example**:
```typescript
import cacheService from './services/cacheService.js';

// Simple get/set
await cacheService.set('key', data, { ttl: 300 });
const data = await cacheService.get('key');

// Get or set pattern
const data = await cacheService.getOrSet(
  'key',
  async () => fetchDataFromDatabase(),
  { ttl: 300 }
);

// Pattern-based invalidation
await cacheService.deletePattern('complaints:*');
```

### 2. Performance Monitoring Service

**Location**: `backend/src/services/performanceMonitoringService.ts`

Tracks and records:
- API request metrics (response times, success/failure rates)
- Cache hit/miss ratios
- Database query performance
- Slow request detection
- System resource usage

**Metrics Available**:
- Request metrics: total, successful, failed, average response time
- Cache metrics: hits, misses, hit rate, total keys
- Database metrics: query count, slow queries, connection pool stats

### 3. API Response Caching Middleware

**Location**: `backend/src/middleware/cacheMiddleware.ts`

Provides middleware for caching API responses:
- `cacheComplaintList` - Caches complaint list queries (1 minute TTL)
- `cacheComplaintDetails` - Caches individual complaint details (2 minutes TTL)
- `cacheComplaintStats` - Caches statistics (5 minutes TTL)
- `cacheUserProfile` - Caches user profiles (10 minutes TTL)
- `invalidateComplaintCache` - Invalidates complaint-related caches

**Usage in Routes**:
```typescript
router.get(
  '/complaints',
  cacheComplaintList,
  asyncHandler(complaintController.searchComplaints)
);

router.put(
  '/complaints/:id',
  invalidateComplaintCache,
  asyncHandler(complaintController.updateComplaint)
);
```

### 4. Performance Tracking Middleware

**Location**: `backend/src/middleware/performanceMiddleware.ts`

Automatically tracks:
- Request response times
- Slow request warnings (> 2 seconds)
- Performance headers in responses
- Request/response metrics

### 5. Database Optimization

**Enhanced Connection Pooling** (`backend/src/config/database.ts`):
```typescript
pool: {
  max: 20,        // Maximum connections
  min: 5,         // Minimum connections
  acquire: 30000, // Max time to acquire connection
  idle: 10000,    // Max idle time before releasing
  evict: 1000,    // Check for idle connections interval
}
```

**Query Optimization Settings**:
- Statement timeout: 30 seconds
- Idle transaction timeout: 60 seconds
- Query execution time benchmarking in development

**Database Indexes** (`backend/src/migrations/20241108000006-add-performance-indexes.cjs`):

Composite indexes for common query patterns:
- `complaints`: status+priority, status+created_at, user_id+status, assigned_to+status
- `notifications`: user_id+is_read, user_id+created_at
- `activity_logs`: complaint_id+timestamp, user_id+timestamp
- `users`: role+is_active, hostel_block+role

### 6. Service-Level Caching

**Complaint Service** (`backend/src/services/complaintService.ts`):
- Caches individual complaint lookups (2 minutes)
- Caches complaint statistics (5 minutes)
- Automatic cache invalidation on updates

## Monitoring Endpoints

All monitoring endpoints require admin authentication.

### GET `/api/v1/monitoring/metrics/performance`
Returns comprehensive performance metrics including request, cache, and database statistics.

**Response**:
```json
{
  "success": true,
  "data": {
    "requests": {
      "totalRequests": 1000,
      "successfulRequests": 950,
      "failedRequests": 50,
      "averageResponseTime": 150
    },
    "cache": {
      "hits": 800,
      "misses": 200,
      "hitRate": 80.0,
      "totalKeys": 150
    },
    "database": {
      "totalQueries": 500,
      "slowQueries": 5,
      "averageQueryTime": 50
    }
  }
}
```

### GET `/api/v1/monitoring/metrics/cache`
Returns detailed cache statistics and metrics.

### GET `/api/v1/monitoring/metrics/database`
Returns database connection pool statistics and query metrics.

### GET `/api/v1/monitoring/metrics/system`
Returns comprehensive system metrics including CPU, memory, and all performance data.

### POST `/api/v1/monitoring/cache/clear`
Clears all cached data (admin only).

## Environment Variables

Configure caching and performance settings via environment variables:

```env
# Redis Configuration
REDIS_URL=redis://localhost:6379

# Database Pool Configuration
DB_POOL_MAX=20
DB_POOL_MIN=5
DB_POOL_ACQUIRE=30000
DB_POOL_IDLE=10000
DB_POOL_EVICT=1000
```

## Cache Strategy

### What Gets Cached
1. **Complaint Lists** (1 minute TTL)
   - Frequently accessed by all user roles
   - Short TTL due to frequent updates

2. **Complaint Details** (2 minutes TTL)
   - Individual complaint lookups
   - Moderate TTL for balance between freshness and performance

3. **Statistics** (5 minutes TTL)
   - Dashboard statistics
   - Longer TTL as aggregate data changes less frequently

4. **User Profiles** (10 minutes TTL)
   - User information
   - Longest TTL as user data rarely changes

### Cache Invalidation
Caches are automatically invalidated when:
- Complaints are created, updated, or deleted
- Complaint status changes
- Complaints are assigned to workers
- Proof of work is submitted

Pattern-based invalidation ensures related caches are cleared:
```typescript
// Invalidates all complaint-related caches
await cacheService.deletePattern('complaints:*');
```

## Performance Best Practices

1. **Use Caching Middleware**: Apply caching middleware to read-heavy endpoints
2. **Invalidate Strategically**: Invalidate only affected caches, not everything
3. **Monitor Metrics**: Regularly check performance metrics via monitoring endpoints
4. **Optimize Queries**: Use database indexes for frequently queried fields
5. **Connection Pooling**: Ensure proper pool configuration for your load
6. **Cache TTL**: Balance between data freshness and cache effectiveness

## Troubleshooting

### Redis Connection Issues
If Redis is unavailable, the system continues to operate without caching:
```
Redis connection failed - continuing without Redis cache
```

### Slow Queries
Slow queries (> 500ms) are automatically logged:
```
Slow database query detected: { query, executionTime }
```

### Cache Miss Rate
Monitor cache hit rate via metrics endpoint. Low hit rates may indicate:
- TTL too short
- Cache invalidation too aggressive
- Queries not cacheable

### High Memory Usage
If Redis memory usage is high:
1. Check cache statistics: `GET /api/v1/monitoring/metrics/cache`
2. Reduce TTL values
3. Clear cache: `POST /api/v1/monitoring/cache/clear`
4. Review caching strategy

## Performance Improvements

Expected performance improvements with caching enabled:
- **Complaint List Queries**: 60-80% faster (cache hit)
- **Complaint Details**: 70-90% faster (cache hit)
- **Statistics Queries**: 80-95% faster (cache hit)
- **Database Load**: 40-60% reduction
- **API Response Times**: 50-70% improvement for cached endpoints

## Future Enhancements

Potential future optimizations:
1. Query result caching at database level
2. CDN integration for static assets
3. GraphQL with DataLoader for batch loading
4. Read replicas for database scaling
5. Advanced cache warming strategies
6. Predictive cache preloading
