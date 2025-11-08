# Performance Tests

Comprehensive performance testing suite for the VNIT Hostel Grievance Management System.

## Overview

This test suite includes three types of performance tests:

1. **Load Tests** - Tests system performance under normal and expected load conditions
2. **Stress Tests** - Tests system behavior under extreme load and identifies breaking points
3. **WebSocket Stress Tests** - Tests real-time communication performance under concurrent connections

## Prerequisites

- Node.js 18+ installed
- Backend server running (default: http://localhost:3001)
- Database initialized with demo data
- Redis server running (optional, but recommended)

## Installation

Install the required dependencies:

```bash
npm install --save-dev autocannon socket.io-client @types/autocannon
```

## Running Tests

### Run All Performance Tests

Execute the complete test suite:

```bash
npm run test:performance
```

### Run Individual Test Suites

**Load Tests Only:**
```bash
npm run test:load
```

**Stress Tests Only:**
```bash
npm run test:stress
```

**WebSocket Tests Only:**
```bash
npm run test:websocket
```

### Custom API URL

To test against a different server:

```bash
API_URL=http://your-server:3001 npm run test:performance
```

## Test Descriptions

### Load Tests

Tests the system under normal operating conditions:

- **Health Check** - Baseline performance test
- **Authentication** - Login endpoint performance
- **List Complaints** - Read-heavy operations with caching
- **Complaint Statistics** - Cached data retrieval
- **Create Complaint** - Write-heavy operations
- **Notifications** - Real-time notification delivery
- **Token Verification** - Authentication middleware performance

**Metrics Collected:**
- Requests per second
- Average latency
- P50, P95, P99 latency percentiles
- Throughput (MB/s)
- Error rates
- HTTP status code distribution

### Stress Tests

Tests system behavior under extreme conditions:

#### 1. Incremental Stress Test
Gradually increases load to find the breaking point:
- Starts with low connections
- Increases by step size (default: 50)
- Identifies degradation threshold
- Maximum: 500 concurrent connections

#### 2. Spike Test
Tests system response to sudden traffic surges:
- Phase 1: Normal load (50 connections)
- Phase 2: Sudden spike (500 connections)
- Phase 3: Recovery (50 connections)
- Measures latency increase and recovery time

#### 3. Endurance Test
Tests system stability under sustained load:
- 100 concurrent connections
- Sustained for 30-60 seconds
- Monitors for memory leaks and degradation

#### 4. Database Stress Test
Tests write-heavy database operations:
- 50 concurrent connections
- Continuous complaint creation
- Measures database write performance

### WebSocket Stress Tests

Tests real-time communication capabilities:

#### 1. Moderate Load Test
- 50 concurrent WebSocket clients
- 2 messages per second per client
- 15-second duration

#### 2. High Load Test
- 200 concurrent WebSocket clients
- 5 messages per second per client
- 20-second duration

#### 3. Connection Surge Test
- 100 simultaneous connection attempts
- Measures connection establishment time
- Tests connection handling capacity

**Metrics Collected:**
- Connection success rate
- Message delivery rate
- Latency (min, max, average)
- Disconnection rate
- Error count

## Interpreting Results

### Good Performance Indicators

- **Latency:**
  - P50 < 100ms
  - P95 < 500ms
  - P99 < 1000ms

- **Error Rate:** < 0.1%
- **Throughput:** Consistent across test duration
- **Connection Success:** > 99%

### Warning Signs

- **High Latency:** P99 > 2000ms
- **Increasing Errors:** Error rate > 1%
- **Degradation:** Performance drops during sustained load
- **Connection Failures:** Success rate < 95%

### Breaking Points

The stress tests will identify:
- Maximum concurrent connections before degradation
- Request rate limits
- Database write capacity
- WebSocket connection limits

## Performance Optimization Tips

Based on test results, consider:

1. **High Latency:**
   - Enable Redis caching
   - Optimize database queries
   - Add database indexes
   - Implement connection pooling

2. **Low Throughput:**
   - Increase worker processes
   - Enable compression
   - Optimize payload sizes
   - Use CDN for static assets

3. **Connection Issues:**
   - Increase connection limits
   - Optimize WebSocket handling
   - Implement connection pooling
   - Add load balancing

4. **Database Bottlenecks:**
   - Add read replicas
   - Implement write batching
   - Optimize queries
   - Add appropriate indexes

## Continuous Performance Testing

### Integration with CI/CD

Add performance tests to your CI/CD pipeline:

```yaml
# Example GitHub Actions workflow
- name: Run Performance Tests
  run: |
    npm run dev &
    sleep 10
    npm run test:performance
  env:
    API_URL: http://localhost:3001
```

### Performance Benchmarking

Run tests regularly to track performance trends:

```bash
# Run weekly performance benchmarks
npm run test:performance > performance-$(date +%Y%m%d).log
```

### Monitoring in Production

Use the test patterns to set up production monitoring:
- Set up alerts for P95 latency > 500ms
- Monitor error rates
- Track request rates
- Monitor WebSocket connection counts

## Troubleshooting

### Tests Failing to Connect

```bash
# Ensure server is running
curl http://localhost:3001/health

# Check if port is correct
netstat -an | grep 3001
```

### Authentication Errors

```bash
# Ensure demo data is seeded
npm run init-demo

# Verify credentials in test files
# Default: studentId: BT21CSE001, password: password123
```

### High Error Rates

- Check server logs for errors
- Verify database connection
- Ensure Redis is running (if configured)
- Check system resources (CPU, memory)

### WebSocket Connection Issues

- Verify WebSocket server is initialized
- Check firewall settings
- Ensure proper CORS configuration
- Verify authentication token is valid

## Best Practices

1. **Run tests in isolation** - Don't run on production servers
2. **Warm up the system** - Run a small test first to warm caches
3. **Monitor resources** - Watch CPU, memory, and disk I/O during tests
4. **Document baselines** - Record initial performance metrics
5. **Test incrementally** - Start with small loads and increase gradually
6. **Allow recovery time** - Pause between test suites
7. **Analyze trends** - Compare results over time

## Contributing

When adding new performance tests:

1. Follow the existing test structure
2. Include clear documentation
3. Add appropriate metrics collection
4. Update this README
5. Test locally before committing

## Support

For issues or questions:
- Check server logs in `backend/logs/`
- Review test output for specific errors
- Verify system requirements are met
- Ensure all dependencies are installed
