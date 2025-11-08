/**
 * Master Performance Test Runner
 * Executes all performance tests in sequence
 */

import { runPerformanceTests } from './load-test.js';
import { runStressTests } from './stress-test.js';
import { runWebSocketStressTests } from './websocket-stress-test.js';

interface TestSuite {
  name: string;
  description: string;
  run: () => Promise<void>;
}

const testSuites: TestSuite[] = [
  {
    name: 'Load Tests',
    description: 'Tests system performance under normal and expected load conditions',
    run: runPerformanceTests,
  },
  {
    name: 'Stress Tests',
    description: 'Tests system behavior under extreme load and identifies breaking points',
    run: runStressTests,
  },
  {
    name: 'WebSocket Stress Tests',
    description: 'Tests real-time communication performance under concurrent connections',
    run: runWebSocketStressTests,
  },
];

async function runAllPerformanceTests() {
  console.log('\n');
  console.log('═'.repeat(70));
  console.log('🚀 VNIT Hostel Grievance System - Complete Performance Test Suite');
  console.log('═'.repeat(70));
  console.log(`Started at: ${new Date().toISOString()}`);
  console.log(`API URL: ${process.env.API_URL || 'http://localhost:3001'}`);
  console.log('═'.repeat(70));

  const results: { suite: string; success: boolean; error?: Error }[] = [];
  const startTime = Date.now();

  for (const suite of testSuites) {
    console.log(`\n\n${'═'.repeat(70)}`);
    console.log(`📋 Test Suite: ${suite.name}`);
    console.log(`📝 ${suite.description}`);
    console.log('═'.repeat(70));

    try {
      await suite.run();
      results.push({ suite: suite.name, success: true });
      console.log(`\n✅ ${suite.name} completed successfully`);
    } catch (error) {
      results.push({
        suite: suite.name,
        success: false,
        error: error as Error,
      });
      console.error(`\n❌ ${suite.name} failed:`, error);
    }

    // Pause between test suites to allow system recovery
    if (suite !== testSuites[testSuites.length - 1]) {
      console.log('\n⏸️  Pausing for 10 seconds to allow system recovery...');
      await new Promise((resolve) => setTimeout(resolve, 10000));
    }
  }

  const totalTime = Date.now() - startTime;

  // Print final summary
  console.log('\n\n');
  console.log('═'.repeat(70));
  console.log('📊 FINAL PERFORMANCE TEST SUMMARY');
  console.log('═'.repeat(70));
  console.log(`Total Duration: ${(totalTime / 1000 / 60).toFixed(2)} minutes`);
  console.log(`Completed at: ${new Date().toISOString()}`);
  console.log('\n');

  console.log('Test Suite Results:');
  console.log('─'.repeat(70));

  results.forEach((result) => {
    const status = result.success ? '✅ PASSED' : '❌ FAILED';
    console.log(`${status.padEnd(12)} | ${result.suite}`);
    if (!result.success && result.error) {
      console.log(`             | Error: ${result.error.message}`);
    }
  });

  console.log('─'.repeat(70));

  const passedTests = results.filter((r) => r.success).length;
  const failedTests = results.filter((r) => !r.success).length;

  console.log(`\nTotal: ${results.length} | Passed: ${passedTests} | Failed: ${failedTests}`);
  console.log('═'.repeat(70));

  if (failedTests > 0) {
    console.log('\n⚠️  Some tests failed. Please review the errors above.');
    process.exit(1);
  } else {
    console.log('\n🎉 All performance tests passed successfully!');
    console.log('\n📈 Performance Test Recommendations:');
    console.log('   • Review latency metrics to identify optimization opportunities');
    console.log('   • Monitor error rates and breaking points for capacity planning');
    console.log('   • Compare results over time to track performance trends');
    console.log('   • Consider horizontal scaling if approaching breaking points');
    console.log('═'.repeat(70));
    process.exit(0);
  }
}

// Handle uncaught errors
process.on('unhandledRejection', (error) => {
  console.error('\n❌ Unhandled rejection:', error);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('\n❌ Uncaught exception:', error);
  process.exit(1);
});

// Run all tests
runAllPerformanceTests();
