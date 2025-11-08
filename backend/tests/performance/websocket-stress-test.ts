import { io, Socket } from 'socket.io-client';
import axios from 'axios';

/**
 * WebSocket Stress Test
 * Tests real-time communication under load
 */

interface WebSocketTestConfig {
  baseUrl: string;
  numClients: number;
  duration: number;
  messageRate: number;
}

interface WebSocketMetrics {
  connectedClients: number;
  messagesReceived: number;
  messagesSent: number;
  avgLatency: number;
  maxLatency: number;
  minLatency: number;
  errors: number;
  disconnections: number;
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
 * Create WebSocket client
 */
function createWebSocketClient(
  baseUrl: string,
  token: string,
  clientId: number
): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = io(baseUrl, {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      resolve(socket);
    });

    socket.on('connect_error', (error) => {
      reject(error);
    });

    // Set timeout for connection
    setTimeout(() => {
      if (!socket.connected) {
        reject(new Error(`Client ${clientId} connection timeout`));
      }
    }, 10000);
  });
}

/**
 * Run WebSocket stress test
 */
async function runWebSocketStressTest(config: WebSocketTestConfig): Promise<WebSocketMetrics> {
  console.log('\n🔌 Starting WebSocket Stress Test');
  console.log('═'.repeat(60));
  console.log(`Base URL: ${config.baseUrl}`);
  console.log(`Number of Clients: ${config.numClients}`);
  console.log(`Duration: ${config.duration}s`);
  console.log(`Message Rate: ${config.messageRate} msg/s per client`);
  console.log('═'.repeat(60));

  const metrics: WebSocketMetrics = {
    connectedClients: 0,
    messagesReceived: 0,
    messagesSent: 0,
    avgLatency: 0,
    maxLatency: 0,
    minLatency: Infinity,
    errors: 0,
    disconnections: 0,
  };

  const latencies: number[] = [];
  const clients: Socket[] = [];

  try {
    // Get authentication token
    console.log('\n🔐 Obtaining authentication token...');
    const token = await getAuthToken(config.baseUrl);

    // Create clients
    console.log(`\n📡 Connecting ${config.numClients} WebSocket clients...`);
    const connectionPromises: Promise<Socket>[] = [];

    for (let i = 0; i < config.numClients; i++) {
      connectionPromises.push(createWebSocketClient(config.baseUrl, token, i));

      // Stagger connections to avoid overwhelming the server
      if ((i + 1) % 10 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    const connectedClients = await Promise.allSettled(connectionPromises);
    
    connectedClients.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        const socket = result.value;
        clients.push(socket);
        metrics.connectedClients++;

        // Set up event listeners
        socket.on('notification', (data) => {
          metrics.messagesReceived++;
          
          if (data.timestamp) {
            const latency = Date.now() - new Date(data.timestamp).getTime();
            latencies.push(latency);
            metrics.maxLatency = Math.max(metrics.maxLatency, latency);
            metrics.minLatency = Math.min(metrics.minLatency, latency);
          }
        });

        socket.on('complaint:update', () => {
          metrics.messagesReceived++;
        });

        socket.on('emergency:alert', () => {
          metrics.messagesReceived++;
        });

        socket.on('disconnect', () => {
          metrics.disconnections++;
        });

        socket.on('error', () => {
          metrics.errors++;
        });
      } else {
        console.error(`Failed to connect client ${index}:`, result.reason);
        metrics.errors++;
      }
    });

    console.log(`✅ Connected ${metrics.connectedClients}/${config.numClients} clients`);

    // Run test for specified duration
    console.log(`\n⏱️  Running test for ${config.duration} seconds...`);
    const startTime = Date.now();
    const endTime = startTime + config.duration * 1000;

    // Simulate message sending
    const messageInterval = setInterval(() => {
      if (Date.now() >= endTime) {
        clearInterval(messageInterval);
        return;
      }

      // Randomly select clients to emit events
      const numMessagesToSend = Math.floor(config.messageRate * clients.length);
      
      for (let i = 0; i < numMessagesToSend; i++) {
        const randomClient = clients[Math.floor(Math.random() * clients.length)];
        if (randomClient && randomClient.connected) {
          randomClient.emit('ping', { timestamp: Date.now() });
          metrics.messagesSent++;
        }
      }
    }, 1000);

    // Wait for test duration
    await new Promise((resolve) => setTimeout(resolve, config.duration * 1000));
    clearInterval(messageInterval);

    // Calculate average latency
    if (latencies.length > 0) {
      metrics.avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;
    }

    // Cleanup
    console.log('\n🧹 Disconnecting clients...');
    clients.forEach((socket) => {
      if (socket.connected) {
        socket.disconnect();
      }
    });

    // Print results
    console.log('\n═'.repeat(60));
    console.log('📊 WebSocket Stress Test Results');
    console.log('═'.repeat(60));
    console.log(`Connected Clients:    ${metrics.connectedClients}/${config.numClients}`);
    console.log(`Messages Sent:        ${metrics.messagesSent}`);
    console.log(`Messages Received:    ${metrics.messagesReceived}`);
    console.log(`Avg Latency:          ${metrics.avgLatency.toFixed(2)}ms`);
    console.log(`Min Latency:          ${metrics.minLatency === Infinity ? 'N/A' : metrics.minLatency + 'ms'}`);
    console.log(`Max Latency:          ${metrics.maxLatency}ms`);
    console.log(`Errors:               ${metrics.errors}`);
    console.log(`Disconnections:       ${metrics.disconnections}`);
    console.log(`Connection Success:   ${((metrics.connectedClients / config.numClients) * 100).toFixed(2)}%`);
    console.log('═'.repeat(60));

    return metrics;
  } catch (error) {
    console.error('\n❌ WebSocket stress test failed:', error);
    
    // Cleanup on error
    clients.forEach((socket) => {
      if (socket.connected) {
        socket.disconnect();
      }
    });

    throw error;
  }
}

/**
 * WebSocket connection surge test
 */
async function connectionSurgeTest(baseUrl: string): Promise<void> {
  console.log('\n⚡ Starting WebSocket Connection Surge Test');
  console.log('═'.repeat(60));

  const token = await getAuthToken(baseUrl);
  const surgeSize = 100;
  const clients: Socket[] = [];

  console.log(`\n📡 Attempting to connect ${surgeSize} clients simultaneously...`);
  const startTime = Date.now();

  const connectionPromises = Array.from({ length: surgeSize }, (_, i) =>
    createWebSocketClient(baseUrl, token, i)
  );

  const results = await Promise.allSettled(connectionPromises);
  const connectionTime = Date.now() - startTime;

  let successful = 0;
  let failed = 0;

  results.forEach((result) => {
    if (result.status === 'fulfilled') {
      successful++;
      clients.push(result.value);
    } else {
      failed++;
    }
  });

  console.log('\n📊 Connection Surge Results');
  console.log('─'.repeat(60));
  console.log(`Total Attempts:       ${surgeSize}`);
  console.log(`Successful:           ${successful}`);
  console.log(`Failed:               ${failed}`);
  console.log(`Success Rate:         ${((successful / surgeSize) * 100).toFixed(2)}%`);
  console.log(`Connection Time:      ${connectionTime}ms`);
  console.log(`Avg Time per Client:  ${(connectionTime / surgeSize).toFixed(2)}ms`);
  console.log('─'.repeat(60));

  // Cleanup
  clients.forEach((socket) => {
    if (socket.connected) {
      socket.disconnect();
    }
  });
}

/**
 * Main WebSocket stress test suite
 */
async function runWebSocketStressTests() {
  const baseUrl = process.env.API_URL || 'http://localhost:3001';

  console.log('═'.repeat(60));
  console.log('🔌 VNIT Hostel Grievance System - WebSocket Stress Tests');
  console.log('═'.repeat(60));
  console.log(`Started at: ${new Date().toISOString()}`);

  try {
    // Test 1: Moderate load
    await runWebSocketStressTest({
      baseUrl,
      numClients: 50,
      duration: 15,
      messageRate: 2,
    });

    await new Promise((resolve) => setTimeout(resolve, 3000));

    // Test 2: High load
    await runWebSocketStressTest({
      baseUrl,
      numClients: 200,
      duration: 20,
      messageRate: 5,
    });

    await new Promise((resolve) => setTimeout(resolve, 3000));

    // Test 3: Connection surge
    await connectionSurgeTest(baseUrl);

    console.log('\n═'.repeat(60));
    console.log('✅ All WebSocket stress tests completed');
    console.log(`Finished at: ${new Date().toISOString()}`);
    console.log('═'.repeat(60));
  } catch (error) {
    console.error('\n❌ WebSocket stress tests failed:', error);
    process.exit(1);
  }
}

// Run tests if executed directly
if (require.main === module || process.argv[1]?.includes('websocket-stress-test')) {
  runWebSocketStressTests()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { runWebSocketStressTest, connectionSurgeTest, runWebSocketStressTests };
