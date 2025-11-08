import { Sequelize, ConnectionError, ValidationError } from 'sequelize';
import sequelize from '../config/database.js';
import { User } from '../models/index.js';

export class DatabaseManager {
  private static instance: DatabaseManager;
  private isConnected: boolean = false;
  private connectionRetries: number = 0;
  private maxRetries: number = 5;
  private retryDelay: number = 5000; // 5 seconds

  private constructor() {}

  public static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  public async connect(): Promise<void> {
    try {
      await sequelize.authenticate();
      this.isConnected = true;
      this.connectionRetries = 0;
      console.log('✅ Database connection established successfully');
    } catch (error) {
      this.isConnected = false;
      this.connectionRetries++;
      
      console.error(`❌ Database connection failed (attempt ${this.connectionRetries}/${this.maxRetries}):`, error);
      
      if (this.connectionRetries < this.maxRetries) {
        console.log(`🔄 Retrying connection in ${this.retryDelay / 1000} seconds...`);
        setTimeout(() => this.connect(), this.retryDelay);
      } else {
        throw new Error(`Failed to connect to database after ${this.maxRetries} attempts`);
      }
    }
  }

  public async disconnect(): Promise<void> {
    try {
      await sequelize.close();
      this.isConnected = false;
      console.log('✅ Database connection closed successfully');
    } catch (error) {
      console.error('❌ Error closing database connection:', error);
      throw error;
    }
  }

  public async syncDatabase(options: { force?: boolean; alter?: boolean } = {}): Promise<void> {
    try {
      await sequelize.sync(options);
      console.log('✅ Database synchronized successfully');
    } catch (error) {
      console.error('❌ Database synchronization failed:', error);
      throw error;
    }
  }

  public async runMigrations(): Promise<void> {
    try {
      // This would typically use Sequelize CLI or Umzug for migrations
      console.log('🔄 Running database migrations...');
      // For now, we'll use sync as a placeholder
      await this.syncDatabase({ alter: true });
      console.log('✅ Database migrations completed');
    } catch (error) {
      console.error('❌ Database migration failed:', error);
      throw error;
    }
  }

  public async runSeeders(): Promise<void> {
    try {
      console.log('🔄 Running database seeders...');
      
      // Check if data already exists
      const userCount = await User.count();
      if (userCount > 0) {
        console.log('📊 Database already contains data, skipping seeders');
        return;
      }

      // This would typically use Sequelize CLI for seeders
      console.log('✅ Database seeders completed');
    } catch (error) {
      console.error('❌ Database seeding failed:', error);
      throw error;
    }
  }

  public async healthCheck(): Promise<{
    status: 'healthy' | 'unhealthy';
    details: {
      connected: boolean;
      responseTime: number;
      poolStatus?: any;
    };
  }> {
    const startTime = Date.now();
    
    try {
      await sequelize.authenticate();
      const responseTime = Date.now() - startTime;
      
      return {
        status: 'healthy',
        details: {
          connected: true,
          responseTime,
          poolStatus: {
            total: (sequelize.connectionManager as any).pool?.size || 0,
            used: (sequelize.connectionManager as any).pool?.used || 0,
            waiting: (sequelize.connectionManager as any).pool?.pending || 0,
          },
        },
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      return {
        status: 'unhealthy',
        details: {
          connected: false,
          responseTime,
        },
      };
    }
  }

  public async getConnectionInfo(): Promise<{
    dialect: string;
    host: string;
    port: number;
    database: string;
    poolConfig: any;
  }> {
    const config = sequelize.config as any;
    
    return {
      dialect: config.dialect || 'postgres',
      host: config.host || 'localhost',
      port: parseInt(config.port) || 5432,
      database: config.database || 'unknown',
      poolConfig: config.pool,
    };
  }

  public isHealthy(): boolean {
    return this.isConnected;
  }

  public getSequelizeInstance(): Sequelize {
    return sequelize;
  }

  // Transaction helper methods
  public async withTransaction<T>(
    callback: (transaction: any) => Promise<T>
  ): Promise<T> {
    const transaction = await sequelize.transaction();
    
    try {
      const result = await callback(transaction);
      await transaction.commit();
      return result;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  // Query helper methods
  public async executeRawQuery(
    query: string,
    replacements?: any
  ): Promise<any> {
    try {
      const [results] = await sequelize.query(query, {
        replacements,
        type: (sequelize as any).QueryTypes.SELECT,
      });
      return results;
    } catch (error) {
      console.error('❌ Raw query execution failed:', error);
      throw error;
    }
  }

  // Backup and restore helpers
  public async createBackup(): Promise<string> {
    // This would implement database backup logic
    throw new Error('Backup functionality not implemented yet');
  }

  public async restoreBackup(_backupPath: string): Promise<void> {
    // This would implement database restore logic
    throw new Error('Restore functionality not implemented yet');
  }
}

// Export singleton instance
export const dbManager = DatabaseManager.getInstance();

// Export utility functions
export const connectDatabase = () => dbManager.connect();
export const disconnectDatabase = () => dbManager.disconnect();
export const syncDatabase = (options?: { force?: boolean; alter?: boolean }) => 
  dbManager.syncDatabase(options);
export const healthCheckDatabase = () => dbManager.healthCheck();

// Error handling utilities
export const isDatabaseError = (error: any): boolean => {
  return error instanceof ConnectionError || 
         error instanceof ValidationError ||
         error.name === 'SequelizeError';
};

export const handleDatabaseError = (error: any): {
  message: string;
  code: string;
  isRetryable: boolean;
} => {
  if (error instanceof ConnectionError) {
    return {
      message: 'Database connection failed',
      code: 'DB_CONNECTION_ERROR',
      isRetryable: true,
    };
  }
  
  if (error instanceof ValidationError) {
    return {
      message: error.message,
      code: 'DB_VALIDATION_ERROR',
      isRetryable: false,
    };
  }
  
  return {
    message: 'Unknown database error',
    code: 'DB_UNKNOWN_ERROR',
    isRetryable: false,
  };
};