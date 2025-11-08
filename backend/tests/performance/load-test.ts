import autocannon from 'autocannon';
import { URL } from 'url';

/**
 * Performance Test Configuration
 */
interface LoadTestConfig {
  url: string;
  connections: number;
  duration: number;
  pipelining: number;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  title?: string;
}

/**
 * Run a load test with autocannon
 */
async function runLoadTest(config: LoadTestConfig): Promise<autocannon.Result> {
  console.log(`\n🚀 Starting load test: ${config.title || config.url}`);
  console.log(`   Connections: ${config.connections}`);
  console.log(`   Duration: ${config.duration}s`);
  console.log(`   Pipelining: ${config.pipelining}`);

  const result = await autocannon({
    url: config.url,
    connections: config.connections,
    duration: config.duration,
    pipelining: config.pipelining,
    method: config.method || 'GET',
    headers: config.headers,
    body: config.body,
  });

  return result;
}

/**
 * Print test results
 */
function printResults(result: autocannon.Result, testName: string): void {
  console.log(`\n📊 Results for: ${testName}`);
  console.log('─'.repeat(60));
  console.log(`Total Requests:     ${result.requests.total}`);
  console.log(`Requests/sec:       ${result.requests.average}`);
  console.log(`Latency (avg):      ${result.latency.mean.toFixed(2)}ms`);
  console.log(`Latency (p50):      ${result.latency.p50}ms`);
  console.log(`Latency (p95):      ${result.latency.p95}ms`);
  console.log(`Latency (p99):      ${result.latency.p99}ms`);
  console.log(`Throughput:         ${(result.throughput.average / 1024 / 1024).toFixed(2)} MB/s`);
  console.log(`Errors:             ${result.errors}`);
  console.log(`Timeouts:           ${result.timeouts}`);
  console.log(`2xx responses:      ${result['2xx']}`);
  console.log(`4xx responses:      ${result['4xx']}`);
  console.log(`5xx responses:      ${result['5xx']}`);
  console.log('─'.repeat(60));
}

/**
 * Generate authentication token for authenticated endpoints
 */
async function getAuthToken(baseUrl: string): Promise<string> {
  const axios = (await import('axios')).default;
  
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
 * Main test suite
 */
async function runPerformanceTests() {
  const baseUrl = process.env.API_URL || 'http://localhost:3001';
  
  console.log('═'.repeat(60));
  console.log('🔥 VNIT Hostel Grievance System - Load Tests');
  console.log('═'.repeat(60));
  console.log(`Base URL: ${baseUrl}`);
  console.log(`Started at: ${new Date().toISOString()}`);

  try {
    // Test 1: Health Check Endpoint (Baseline)
    const healthTest = await runLoadTest({
      url: `${baseUrl}/health`,
      connections: 50,
      duration: 10,
      pipelining: 10,
      title: 'Health Check Endpoint',
    });
    printResults(healthTest, 'Health Check Endpoint');

    // Get authentication token
    console.log('\n🔐 Obtaining authentication token...');
    const authToken = await getAuthToken(baseUrl);
    console.log('✅ Authentication successful');

    const authHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`,
    };

    // Test 2: Authentication Endpoint
    const authTest = await runLoadTest({
      url: `${baseUrl}/api/v1/auth/login`,
      connections: 20,
      duration: 10,
      pipelining: 1,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: 'BT21CSE001',
        password: 'password123',
      }),
      title: 'Authentication Login',
    });
    printResults(authTest, 'Authentication Login');

    // Test 3: List Complaints (Read-heavy)
    const listComplaintsTest = await runLoadTest({
      url: `${baseUrl}/api/v1/complaints?page=1&limit=20`,
      connections: 100,
      duration: 15,
      pipelining: 10,
      headers: authHeaders,
      title: 'List Complaints (Read-heavy)',
    });
    printResults(listComplaintsTest, 'List Complaints');

    // Test 4: Get Complaint Stats (Cached)
    const statsTest = await runLoadTest({
      url: `${baseUrl}/api/v1/complaints/stats`,
      connections: 100,
      duration: 15,
      pipelining: 10,
      headers: authHeaders,
      title: 'Complaint Statistics (Cached)',
    });
    printResults(statsTest, 'Complaint Statistics');

    // Test 5: Create Complaint (Write-heavy)
    const createComplaintTest = await runLoadTest({
      url: `${baseUrl}/api/v1/complaints`,
      connections: 50,
      duration: 10,
      pipelining: 1,
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Load Test Complaint',
        description: 'This is a performance test complaint with sufficient description length',
        category: 'maintenance',
        priority: 'medium',
        location: {
          block: 'A',
          floor: 2,
          room: '201',
        },
      }),
      title: 'Create Complaint (Write-heavy)',
    });
    printResults(createComplaintTest, 'Create Complaint');

    // Test 6: Get Notifications
    const notificationsTest = await runLoadTest({
      url: `${baseUrl}/api/v1/notifications?page=1&limit=20`,
      connections: 80,
      duration: 10,
      pipelining: 10,
      headers: authHeaders,
      title: 'Get Notifications',
    });
    printResults(notificationsTest, 'Get Notifications');

    // Test 7: Token Verification
    const verifyTest = await runLoadTest({
      url: `${baseUrl}/api/v1/auth/verify`,
      connections: 100,
      duration: 10,
      pipelining: 10,
      headers: authHeaders,
      title: 'Token Verification',
    });
    printResults(verifyTest, 'Token Verification');

    console.log('\n═'.repeat(60));
    console.log('✅ All load tests completed successfully');
    console.log(`Finished at: ${new Date().toISOString()}`);
    console.log('═'.repeat(60));

  } catch (error) {
    console.error('\n❌ Load tests failed:', error);
    process.exit(1);
  }
}

// Run tests if executed directly
if (require.main === module || process.argv[1]?.includes('load-test')) {
  runPerformanceTests()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { runLoadTest, runPerformanceTests };
