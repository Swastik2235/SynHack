# Performance Tests - Quick Start Guide

Get started with performance testing in 5 minutes!

## Step 1: Install Dependencies

```bash
cd backend
npm install
```

This will install all required dependencies including:
- `autocannon` - HTTP load testing tool
- `socket.io-client` - WebSocket testing client

## Step 2: Start the Server

In one terminal, start the backend server:

```bash
npm run dev
```

Wait for the server to start. You should see:
```
Server running on port 3001
Environment: development
```

## Step 3: Initialize Demo Data

In another terminal, seed the database with test data:

```bash
npm run init-demo
```

This creates test users including:
- Student: BT21CSE001 / password123
- Admin: admin / admin123
- Worker: worker001 / worker123

## Step 4: Run Performance Tests

### Option A: Run All Tests (Recommended for first time)

```bash
npm run test:performance
```

This runs the complete test suite:
- Load tests (~5 minutes)
- Stress tests (~10 minutes)
- WebSocket tests (~5 minutes)

**Total time: ~20 minutes**

### Option B: Run Individual Tests

**Load Tests Only** (fastest, ~5 minutes):
```bash
npm run test:load
```

**Stress Tests Only** (~10 minutes):
```bash
npm run test:stress
```

**WebSocket Tests Only** (~5 minutes):
```bash
npm run test:websocket
```

## Step 5: Review Results

The tests will output detailed metrics including:

- **Requests per second** - How many requests the system can handle
- **Latency** - Response time (P50, P95, P99 percentiles)
- **Error rates** - Failed requests
- **Throughput** - Data transfer rate
- **Breaking points** - Maximum capacity before degradation

### Example Output

```
📊 Results for: List Complaints
────────────────────────────────────────────────────────────
Total Requests:     15000
Requests/sec:       1500.25
Latency (avg):      65.32ms
Latency (p50):      60ms
Latency (p95):      120ms
Latency (p99):      180ms
Throughput:         2.45 MB/s
Errors:             0
────────────────────────────────────────────────────────────
```

## Understanding the Results

### ✅ Good Performance

- P50 latency < 100ms
- P95 latency < 500ms
- P99 latency < 1000ms
- Error rate < 0.1%
- No timeouts

### ⚠️ Needs Attention

- P95 latency > 500ms
- P99 latency > 1000ms
- Error rate > 1%
- Frequent timeouts

### ❌ Critical Issues

- P95 latency > 2000ms
- Error rate > 5%
- System crashes or hangs
- Connection failures

## Common Issues & Solutions

### Issue: "Connection refused"

**Solution:** Make sure the server is running on port 3001

```bash
# Check if server is running
curl http://localhost:3001/health
```

### Issue: "Authentication failed"

**Solution:** Ensure demo data is seeded

```bash
npm run init-demo
```

### Issue: "Too many requests"

**Solution:** Rate limiting is active. This is expected behavior. The tests account for this.

### Issue: High error rates

**Possible causes:**
- Database connection issues
- Redis not running (optional but recommended)
- Insufficient system resources

**Check:**
```bash
# View server logs
tail -f logs/combined.log

# Check system resources
# Windows: Task Manager
# Linux/Mac: top or htop
```

## Customizing Tests

### Change API URL

Test against a different server:

```bash
API_URL=http://your-server:3001 npm run test:performance
```

### Change Test User

Use different credentials:

```bash
TEST_USER_ID=BT21CSE002 TEST_USER_PASSWORD=mypass npm run test:load
```

### Adjust Test Intensity

Edit `backend/tests/performance/config.ts`:

```typescript
export const defaultConfig: PerformanceTestConfig = {
  loadTest: {
    readOperations: {
      connections: 50,  // Reduce from 100
      duration: 10,     // Reduce from 15
      pipelining: 5,    // Reduce from 10
    },
  },
  // ... other settings
};
```

## Next Steps

### 1. Baseline Performance

Run tests on a fresh system to establish baseline metrics:

```bash
npm run test:performance > baseline-$(date +%Y%m%d).log
```

### 2. Regular Testing

Run tests weekly to track performance trends:

```bash
# Add to cron or scheduled task
0 2 * * 0 cd /path/to/backend && npm run test:performance
```

### 3. Pre-deployment Testing

Always run performance tests before deploying:

```bash
# In CI/CD pipeline
npm run test:load  # Quick check
```

### 4. Production Monitoring

Use test patterns to set up monitoring:
- Alert on P95 latency > 500ms
- Alert on error rate > 1%
- Monitor request rates
- Track WebSocket connections

## Performance Optimization Tips

Based on test results:

### If latency is high:
- Enable Redis caching
- Add database indexes
- Optimize queries
- Implement connection pooling

### If throughput is low:
- Enable compression
- Optimize payload sizes
- Use CDN for static files
- Increase worker processes

### If errors are frequent:
- Check database connections
- Verify Redis connectivity
- Review error logs
- Check system resources

### If WebSocket issues:
- Increase connection limits
- Optimize event handlers
- Implement connection pooling
- Add load balancing

## Getting Help

### Check Logs

```bash
# Server logs
tail -f backend/logs/combined.log
tail -f backend/logs/error.log

# Test output
npm run test:load 2>&1 | tee test-output.log
```

### Verify System Health

```bash
# Health check
curl http://localhost:3001/health

# API info
curl http://localhost:3001/api/v1

# Database connection
# Check server logs for "Database connection established"
```

### Debug Mode

Add verbose logging:

```bash
DEBUG=* npm run test:load
```

## Best Practices

1. ✅ **Run tests in isolation** - Don't test on production
2. ✅ **Warm up first** - Run a small test to warm caches
3. ✅ **Monitor resources** - Watch CPU, memory during tests
4. ✅ **Document baselines** - Save initial results
5. ✅ **Test regularly** - Track performance over time
6. ✅ **Allow recovery** - Pause between test suites
7. ✅ **Compare results** - Look for trends and regressions

## Resources

- [Full Documentation](./README.md)
- [Test Configuration](./config.ts)
- [Load Test Source](./load-test.ts)
- [Stress Test Source](./stress-test.ts)
- [WebSocket Test Source](./websocket-stress-test.ts)

## Support

For issues or questions:
1. Check the [README](./README.md)
2. Review server logs
3. Verify prerequisites
4. Check system resources

Happy testing! 🚀
