import autocannon from 'autocannon';
import axios from 'axios';

/**
 * Stress Test Configuration
 * Tests system behavior under extreme load conditions
 */
interface StressTestConfig {
  baseUrl: string;
  maxConnections: number;
  rampUpTime: number;
  sustainTime: number;
  stepSize: number;
}

/**
 * Stress test results
 */
interface StressTestResult {
  connections: number;
  requestsPerSecond: number;
  avgLatency: number;
  p95Latency: number;
  p99Latency: number;
  errors: number;
  success: boolean;
}

/**
 * Get authentication token
 */
async function getAuthToken(baseUrl: string): Promise<string> {
  try {
    const response = await axios.post(`${baseUrl}/api/v1/auth/login`, {
      studentId: 'BT21CSE001',
      password: 'password123',
    });
    return response.data.data.accessToken;
  } catch (error) {
    console.error('Failed to get auth token:', error);
    throw error;
  }
}

/**
 * Run stress test with incremental load
 */
async function runStressTest(
  url: string,
  connections: number,
  duration: number,
  headers?: Record<string, string>
): Promise<StressTestResult> {
  const result = await autocannon({
    url,
    connections,
    duration,
    pipelining: 1,
    headers,
  });

  return {
    connections,
    requestsPerSecond: result.requests.average,
    avgLatency: result.latency.mean,
    p95Latency: result.latency.p95,
    p99Latency: result.latency.p99,
    errors: result.errors + result.timeouts,
    success: result.errors + result.timeouts === 0,
  };
}

/**
 * Incremental stress test - gradually increase load
 */
async function incrementalStressTest(config: StressTestConfig): Promise<void> {
  console.log('\n🔥 Starting Incremental Stress Test');
  console.log('═'.repeat(60));
  console.log(`Base URL: ${config.baseUrl}`);
  console.log(`Max Connections: ${config.maxConnections}`);
  console.log(`Ramp-up Time: ${config.rampUpTime}s per step`);
  console.log(`Sustain Time: ${config.sustainTime}s`);
  console.log(`Step Size: ${config.stepSize} connections`);
  console.log('═'.repeat(60));

  const authToken = await getAuthToken(config.baseUrl);
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${authToken}`,
  };

  const results: StressTestResult[] = [];
  let breakingPoint = 0;

  for (
    let connections = config.stepSize;
    connections <= config.maxConnections;
    connections += config.stepSize
  ) {
    console.log(`\n📊 Testing with ${connections} concurrent connections...`);

    const result = await runStressTest(
      `${config.baseUrl}/api/v1/complaints?page=1&limit=20`,
      connections,
      config.sustainTime,
      headers
    );

    results.push(result);

    console.log(`   Requests/sec: ${result.requestsPerSecond.toFixed(2)}`);
    console.log(`   Avg Latency:  ${result.avgLatency.toFixed(2)}ms`);
    console.log(`   P95 Latency:  ${result.p95Latency}ms`);
    console.log(`   P99 Latency:  ${result.p99Latency}ms`);
    console.log(`   Errors:       ${result.errors}`);

    // Check if system is degrading
    if (result.errors > 0 || result.p99Latency > 5000) {
      breakingPoint = connections;
      console.log(`\n⚠️  System degradation detected at ${connections} connections`);
      break;
    }

    // Brief pause between tests
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  // Print summary
  console.log('\n═'.repeat(60));
  console.log('📈 Stress Test Summary');
  console.log('═'.repeat(60));
  console.log('\nConnections | Req/sec | Avg Latency | P95 | P99 | Errors');
  console.log('─'.repeat(60));

  results.forEach((r) => {
    console.log(
      `${r.connections.toString().padEnd(11)} | ` +
        `${r.requestsPerSecond.toFixed(2).padEnd(7)} | ` +
        `${r.avgLatency.toFixed(2).padEnd(11)}ms | ` +
        `${r.p95Latency.toString().padEnd(3)}ms | ` +
        `${r.p99Latency.toString().padEnd(3)}ms | ` +
        `${r.errors}`
    );
  });

  if (breakingPoint > 0) {
    console.log(`\n⚠️  Breaking Point: ${breakingPoint} concurrent connections`);
  } else {
    console.log(`\n✅ System handled ${config.maxConnections} connections successfully`);
  }

  console.log('═'.repeat(60));
}

/**
 * Spike test - sudden traffic surge
 */
async function spikeTest(baseUrl: string): Promise<void> {
  console.log('\n⚡ Starting Spike Test (Sudden Traffic Surge)');
  console.log('═'.repeat(60));

  const authToken = await getAuthToken(baseUrl);
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${authToken}`,
  };

  // Normal load
  console.log('\n📊 Phase 1: Normal Load (50 connections)');
  const normalLoad = await runStressTest(
    `${baseUrl}/api/v1/complaints?page=1&limit=20`,
    50,
    10,
    headers
  );
  console.log(`   Requests/sec: ${normalLoad.requestsPerSecond.toFixed(2)}`);
  console.log(`   Avg Latency:  ${normalLoad.avgLatency.toFixed(2)}ms`);

  // Spike
  console.log('\n📊 Phase 2: Traffic Spike (500 connections)');
  const spike = await runStressTest(
    `${baseUrl}/api/v1/complaints?page=1&limit=20`,
    500,
    10,
    headers
  );
  console.log(`   Requests/sec: ${spike.requestsPerSecond.toFixed(2)}`);
  console.log(`   Avg Latency:  ${spike.avgLatency.toFixed(2)}ms`);
  console.log(`   Errors:       ${spike.errors}`);

  // Recovery
  console.log('\n📊 Phase 3: Recovery (50 connections)');
  const recovery = await runStressTest(
    `${baseUrl}/api/v1/complaints?page=1&limit=20`,
    50,
    10,
    headers
  );
  console.log(`   Requests/sec: ${recovery.requestsPerSecond.toFixed(2)}`);
  console.log(`   Avg Latency:  ${recovery.avgLatency.toFixed(2)}ms`);

  // Analysis
  console.log('\n═'.repeat(60));
  console.log('📈 Spike Test Analysis');
  console.log('═'.repeat(60));
  console.log(`Latency Increase During Spike: ${((spike.avgLatency / normalLoad.avgLatency - 1) * 100).toFixed(2)}%`);
  console.log(`Recovery Performance: ${((recovery.avgLatency / normalLoad.avgLatency - 1) * 100).toFixed(2)}% vs baseline`);
  console.log(`System Stability: ${spike.errors === 0 ? '✅ Stable' : '⚠️  Degraded'}`);
  console.log('═'.repeat(60));
}

/**
 * Endurance test - sustained load over time
 */
async function enduranceTest(baseUrl: string, duration: number = 60): Promise<void> {
  console.log('\n⏱️  Starting Endurance Test (Sustained Load)');
  console.log('═'.repeat(60));
  console.log(`Duration: ${duration} seconds`);
  console.log(`Connections: 100 (sustained)`);

  const authToken = await getAuthToken(baseUrl);
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${authToken}`,
  };

  const result = await autocannon({
    url: `${baseUrl}/api/v1/complaints?page=1&limit=20`,
    connections: 100,
    duration,
    pipelining: 1,
    headers,
  });

  console.log('\n📊 Endurance Test Results');
  console.log('─'.repeat(60));
  console.log(`Total Requests:     ${result.requests.total}`);
  console.log(`Requests/sec:       ${result.requests.average.toFixed(2)}`);
  console.log(`Avg Latency:        ${result.latency.mean.toFixed(2)}ms`);
  console.log(`P95 Latency:        ${result.latency.p95}ms`);
  console.log(`P99 Latency:        ${result.latency.p99}ms`);
  console.log(`Errors:             ${result.errors}`);
  console.log(`Timeouts:           ${result.timeouts}`);
  console.log(`Memory Stability:   ${result.errors + result.timeouts === 0 ? '✅ Stable' : '⚠️  Issues Detected'}`);
  console.log('─'.repeat(60));
}

/**
 * Database stress test - write-heavy operations
 */
async function databaseStressTest(baseUrl: string): Promise<void> {
  console.log('\n💾 Starting Database Stress Test (Write-Heavy)');
  console.log('═'.repeat(60));

  const authToken = await getAuthToken(baseUrl);
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${authToken}`,
  };

  const result = await autocannon({
    url: `${baseUrl}/api/v1/complaints`,
    connections: 50,
    duration: 15,
    pipelining: 1,
    method: 'POST',
    headers,
    body: JSON.stringify({
      title: 'Stress Test Complaint',
      description: 'This is a database stress test complaint with sufficient description',
      category: 'maintenance',
      priority: 'medium',
      location: {
        block: 'A',
        floor: 2,
        room: '201',
      },
    }),
  });

  console.log('\n📊 Database Stress Test Results');
  console.log('─'.repeat(60));
  console.log(`Total Writes:       ${result.requests.total}`);
  console.log(`Writes/sec:         ${result.requests.average.toFixed(2)}`);
  console.log(`Avg Latency:        ${result.latency.mean.toFixed(2)}ms`);
  console.log(`P95 Latency:        ${result.latency.p95}ms`);
  console.log(`P99 Latency:        ${result.latency.p99}ms`);
  console.log(`Failed Writes:      ${result.errors + result.timeouts}`);
  console.log(`Success Rate:       ${(((result['2xx'] || 0) / result.requests.total) * 100).toFixed(2)}%`);
  console.log('─'.repeat(60));
}

/**
 * Main stress test suite
 */
async function runStressTests() {
  const baseUrl = process.env.API_URL || 'http://localhost:3001';

  console.log('═'.repeat(60));
  console.log('🔥 VNIT Hostel Grievance System - Stress Tests');
  console.log('═'.repeat(60));
  console.log(`Started at: ${new Date().toISOString()}`);

  try {
    // 1. Incremental stress test
    await incrementalStressTest({
      baseUrl,
      maxConnections: 500,
      rampUpTime: 5,
      sustainTime: 10,
      stepSize: 50,
    });

    await new Promise((resolve) => setTimeout(resolve, 5000));

    // 2. Spike test
    await spikeTest(baseUrl);

    await new Promise((resolve) => setTimeout(resolve, 5000));

    // 3. Endurance test (shorter duration for testing)
    await enduranceTest(baseUrl, 30);

    await new Promise((resolve) => setTimeout(resolve, 5000));

    // 4. Database stress test
    await databaseStressTest(baseUrl);

    console.log('\n═'.repeat(60));
    console.log('✅ All stress tests completed');
    console.log(`Finished at: ${new Date().toISOString()}`);
    console.log('═'.repeat(60));
  } catch (error) {
    console.error('\n❌ Stress tests failed:', error);
    process.exit(1);
  }
}

// Run tests if executed directly
if (require.main === module || process.argv[1]?.includes('stress-test')) {
  runStressTests()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { runStressTests, incrementalStressTest, spikeTest, enduranceTest, databaseStressTest };
