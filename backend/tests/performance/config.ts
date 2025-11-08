/**
 * Performance Test Configuration
 * Centralized configuration for all performance tests
 */

export interface PerformanceTestConfig {
  // API Configuration
  apiUrl: string;
  apiVersion: string;

  // Authentication
  testUser: {
    studentId: string;
    password: string;
  };

  // Load Test Configuration
  loadTest: {
    healthCheck: {
      connections: number;
      duration: number;
      pipelining: number;
    };
    authentication: {
      connections: number;
      duration: number;
      pipelining: number;
    };
    readOperations: {
      connections: number;
      duration: number;
      pipelining: number;
    };
    writeOperations: {
      connections: number;
      duration: number;
      pipelining: number;
    };
  };

  // Stress Test Configuration
  stressTest: {
    incremental: {
      maxConnections: number;
      stepSize: number;
      sustainTime: number;
    };
    spike: {
      normalLoad: number;
      spikeLoad: number;
      duration: number;
    };
    endurance: {
      connections: number;
      duration: number;
    };
    database: {
      connections: number;
      duration: number;
    };
  };

  // WebSocket Test Configuration
  websocketTest: {
    moderate: {
      numClients: number;
      duration: number;
      messageRate: number;
    };
    high: {
      numClients: number;
      duration: number;
      messageRate: number;
    };
    surge: {
      numClients: number;
    };
  };

  // Performance Thresholds
  thresholds: {
    latency: {
      p50: number; // milliseconds
      p95: number;
      p99: number;
    };
    errorRate: number; // percentage
    successRate: number; // percentage
  };
}

/**
 * Default configuration
 */
export const defaultConfig: PerformanceTestConfig = {
  apiUrl: process.env.API_URL || 'http://localhost:3001',
  apiVersion: 'v1',

  testUser: {
    studentId: process.env.TEST_USER_ID || 'BT21CSE001',
    password: process.env.TEST_USER_PASSWORD || 'password123',
  },

  loadTest: {
    healthCheck: {
      connections: 50,
      duration: 10,
      pipelining: 10,
    },
    authentication: {
      connections: 20,
      duration: 10,
      pipelining: 1,
    },
    readOperations: {
      connections: 100,
      duration: 15,
      pipelining: 10,
    },
    writeOperations: {
      connections: 50,
      duration: 10,
      pipelining: 1,
    },
  },

  stressTest: {
    incremental: {
      maxConnections: 500,
      stepSize: 50,
      sustainTime: 10,
    },
    spike: {
      normalLoad: 50,
      spikeLoad: 500,
      duration: 10,
    },
    endurance: {
      connections: 100,
      duration: 30,
    },
    database: {
      connections: 50,
      duration: 15,
    },
  },

  websocketTest: {
    moderate: {
      numClients: 50,
      duration: 15,
      messageRate: 2,
    },
    high: {
      numClients: 200,
      duration: 20,
      messageRate: 5,
    },
    surge: {
      numClients: 100,
    },
  },

  thresholds: {
    latency: {
      p50: 100,
      p95: 500,
      p99: 1000,
    },
    errorRate: 0.1,
    successRate: 99.9,
  },
};

/**
 * Production-like configuration (more aggressive)
 */
export const productionConfig: PerformanceTestConfig = {
  ...defaultConfig,
  loadTest: {
    healthCheck: {
      connections: 100,
      duration: 20,
      pipelining: 10,
    },
    authentication: {
      connections: 50,
      duration: 20,
      pipelining: 1,
    },
    readOperations: {
      connections: 200,
      duration: 30,
      pipelining: 10,
    },
    writeOperations: {
      connections: 100,
      duration: 20,
      pipelining: 1,
    },
  },
  stressTest: {
    incremental: {
      maxConnections: 1000,
      stepSize: 100,
      sustainTime: 15,
    },
    spike: {
      normalLoad: 100,
      spikeLoad: 1000,
      duration: 15,
    },
    endurance: {
      connections: 200,
      duration: 60,
    },
    database: {
      connections: 100,
      duration: 30,
    },
  },
  websocketTest: {
    moderate: {
      numClients: 100,
      duration: 30,
      messageRate: 5,
    },
    high: {
      numClients: 500,
      duration: 30,
      messageRate: 10,
    },
    surge: {
      numClients: 200,
    },
  },
};

/**
 * Get configuration based on environment
 */
export function getConfig(): PerformanceTestConfig {
  const env = process.env.TEST_ENV || 'default';

  switch (env) {
    case 'production':
      return productionConfig;
    default:
      return defaultConfig;
  }
}
