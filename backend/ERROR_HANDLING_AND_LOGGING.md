# Error Handling and Logging System

## Overview

The VNIT Hostel Grievance System implements a comprehensive error handling and logging infrastructure that ensures:

- **Centralized error handling** for all API endpoints
- **Structured logging** with correlation IDs for request tracking
- **User-friendly error messages** that don't expose internal details
- **Audit logging** for all system activities and changes
- **Retry mechanisms** for external service failures
- **Error tracking and monitoring** for system health

## Architecture

### Components

1. **Error Handler Middleware** (`middleware/errorHandler.ts`)
   - Centralized error handling for all routes
   - Automatic error categorization and status code mapping
   - User-friendly error message generation
   - Correlation ID tracking

2. **Custom Error Classes** (`utils/errors.ts`)
   - `AppError` - Base operational error class
   - `ValidationError` - Input validation errors
   - `AuthenticationError` - Authentication failures
   - `AuthorizationError` - Permission denied errors
   - `NotFoundError` - Resource not found errors
   - `ExternalServiceError` - External service failures
   - And more...

3. **Logger** (`utils/logger.ts`)
   - Winston-based structured logging
   - Multiple log levels (error, warn, info, http, debug)
   - File and console transports
   - Automatic log rotation

4. **Audit Logger** (`utils/auditLogger.ts`)
   - Tracks all significant system activities
   - Integrates with database activity logs
   - Provides audit trail for compliance

5. **Activity Log Service** (`services/activityLogService.ts`)
   - Persists activity logs to database
   - Provides query interface for activity history
   - Supports cleanup of old logs

6. **Error Tracking** (`utils/errorTracking.ts`)
   - Monitors error rates and patterns
   - Identifies problematic endpoints
   - Triggers alerts for critical errors

7. **Retry Mechanisms** (`utils/retry.ts`)
   - Exponential backoff for external services
   - Circuit breaker pattern
   - Configurable retry policies

## Usage

### Throwing Errors

```typescript
import { ValidationError, NotFoundError, AuthenticationError } from '../utils/errors.js';

// Validation error
throw new ValidationError('Invalid email format', { field: 'email' });

// Not found error
throw new NotFoundError('Complaint');

// Authentication error
throw new AuthenticationError('Invalid credentials');
```

### Logging

```typescript
import logger from '../utils/logger.js';

// Info logging
logger.info('User logged in', {
  userId: user.id,
  correlationId: req.headers['x-correlation-id'],
});

// Error logging
logger.error('Failed to send email', {
  error: error.message,
  email: user.email,
  correlationId,
});

// Debug logging
logger.debug('Processing request', {
  method: req.method,
  url: req.url,
});
```

### Audit Logging

```typescript
import auditLogger from '../utils/auditLogger.js';

// Log complaint creation
await auditLogger.logComplaintCreated(
  userId,
  userRole,
  complaintId,
  complaintData,
  req.ip,
  req.get('User-Agent'),
  correlationId
);

// Log status change
await auditLogger.logComplaintStatusChanged(
  userId,
  userRole,
  complaintId,
  oldStatus,
  newStatus,
  req.ip,
  req.get('User-Agent'),
  correlationId
);
```

### Activity Logging

```typescript
import activityLogService from '../services/activityLogService.js';

// Log activity
await activityLogService.logComplaintCreated(
  complaintId,
  userId,
  complaintData,
  req.ip,
  req.get('User-Agent'),
  correlationId
);

// Get activity logs
const { logs, total } = await activityLogService.getComplaintActivityLogs(
  complaintId,
  { limit: 50, offset: 0 }
);
```

### Retry Mechanisms

```typescript
import { retryWithBackoff } from '../utils/retry.js';

// Retry with exponential backoff
await retryWithBackoff(
  () => externalService.call(),
  {
    maxAttempts: 3,
    delayMs: 1000,
    backoffMultiplier: 2,
    onRetry: (attempt, error) => {
      logger.warn('Retrying external service call', {
        attempt,
        error: error.message,
      });
    },
  }
);
```

### Circuit Breaker

```typescript
import { CircuitBreaker } from '../utils/retry.js';

const breaker = new CircuitBreaker(5, 60000); // 5 failures, 60s timeout

try {
  const result = await breaker.execute(() => externalService.call());
} catch (error) {
  if (error.message.includes('Circuit breaker is OPEN')) {
    // Service is unavailable, use fallback
  }
}
```

## Error Response Format

All errors follow a consistent format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The information you provided is invalid. Please check your input and try again.",
    "details": {
      "field": "email",
      "value": "invalid-email"
    },
    "timestamp": "2024-11-08T10:30:00.000Z",
    "correlationId": "abc123-def456-ghi789"
  }
}
```

## Correlation IDs

Every request is assigned a correlation ID that tracks it through the entire system:

1. Generated automatically if not provided
2. Included in all log entries
3. Returned in error responses
4. Used to trace requests across services

## Monitoring

### Error Metrics Endpoint

```
GET /api/v1/monitoring/metrics/errors
```

Returns:
- Total error count
- Error rate (errors per minute)
- Errors by type
- Errors by endpoint
- Most common errors
- Most problematic endpoints
- Recent errors

### Health Check Endpoint

```
GET /api/v1/monitoring/health
```

Returns:
- System status (healthy/degraded)
- Error rate
- Memory usage
- Uptime

## Best Practices

### 1. Always Use Correlation IDs

```typescript
const correlationId = req.headers['x-correlation-id'] as string;
logger.info('Processing request', { correlationId });
```

### 2. Log at Appropriate Levels

- **error**: Errors that need immediate attention
- **warn**: Warning conditions (e.g., retries, slow requests)
- **info**: Important business events
- **http**: HTTP request/response logging
- **debug**: Detailed debugging information

### 3. Include Context in Logs

```typescript
logger.error('Failed to process complaint', {
  complaintId,
  userId,
  error: error.message,
  correlationId,
});
```

### 4. Use Structured Logging

```typescript
// Good
logger.info('User action', {
  action: 'complaint_created',
  userId: user.id,
  complaintId: complaint.id,
});

// Bad
logger.info(`User ${user.id} created complaint ${complaint.id}`);
```

### 5. Sanitize Sensitive Data

```typescript
import { sanitizeLogData } from '../utils/loggerConfig.js';

const sanitizedData = sanitizeLogData(userData);
logger.info('User data', sanitizedData);
```

### 6. Handle Errors Gracefully

```typescript
try {
  await riskyOperation();
} catch (error) {
  logger.error('Operation failed', { error });
  // Don't throw if it's not critical
  return fallbackValue;
}
```

### 7. Use Retry for External Services

```typescript
// Always wrap external service calls with retry
await retryWithBackoff(
  () => emailService.send(email),
  { maxAttempts: 3 }
);
```

## Log Files

Logs are stored in the `logs/` directory:

- `error.log` - Error level logs only
- `combined.log` - All logs
- Automatic rotation when files reach 5MB
- Keeps last 5 log files

## Environment Variables

```env
# Logging
LOG_LEVEL=info                    # Log level (error, warn, info, http, debug)
NODE_ENV=production               # Environment (development, production)

# SMTP (for email notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-password

# Twilio (for SMS notifications)
TWILIO_ACCOUNT_SID=your-account-sid
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_PHONE_NUMBER=+1234567890
```

## Troubleshooting

### High Error Rate

1. Check error metrics: `GET /api/v1/monitoring/metrics/errors`
2. Identify most common errors
3. Check most problematic endpoints
4. Review recent error logs

### External Service Failures

1. Check circuit breaker status
2. Review retry logs
3. Verify service credentials
4. Check network connectivity

### Missing Logs

1. Verify LOG_LEVEL environment variable
2. Check log file permissions
3. Ensure logs directory exists
4. Review Winston configuration

## Future Enhancements

- [ ] Integration with external monitoring services (e.g., Sentry, DataDog)
- [ ] Real-time alerting via Slack/PagerDuty
- [ ] Advanced error analytics and reporting
- [ ] Distributed tracing for microservices
- [ ] Log aggregation and search (e.g., ELK stack)
