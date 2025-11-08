import { Sequelize } from 'sequelize';
import { config } from 'dotenv';

config();

// Use SQLite for quick demo, PostgreSQL for production
const dialect = (process.env.DB_DIALECT as any) || 'sqlite';
const isPostgres = dialect === 'postgres';

// Enhanced connection pool configuration
const poolConfig = {
  max: parseInt(process.env.DB_POOL_MAX || '20'), // Maximum connections
  min: parseInt(process.env.DB_POOL_MIN || '5'), // Minimum connections
  acquire: parseInt(process.env.DB_POOL_ACQUIRE || '30000'), // Max time to acquire connection
  idle: parseInt(process.env.DB_POOL_IDLE || '10000'), // Max idle time before releasing
  evict: parseInt(process.env.DB_POOL_EVICT || '1000'), // Check for idle connections interval
};

const sequelize = isPostgres
  ? new Sequelize({
      dialect: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'vnit_hostel_grievance',
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'password',
      pool: poolConfig,
      logging: process.env.NODE_ENV === 'development' ? console.log : false,
      benchmark: process.env.NODE_ENV === 'development', // Log query execution time
      define: {
        timestamps: true,
        underscored: true,
        freezeTableName: true,
      },
      // Query optimization settings
      dialectOptions: {
        statement_timeout: 30000, // 30 seconds query timeout
        idle_in_transaction_session_timeout: 60000, // 60 seconds idle transaction timeout
      },
    })
  : new Sequelize({
      dialect: 'sqlite',
      storage: process.env.DB_STORAGE || './database.sqlite',
      logging: process.env.NODE_ENV === 'development' ? console.log : false,
      benchmark: process.env.NODE_ENV === 'development',
      define: {
        timestamps: true,
        underscored: true,
        freezeTableName: true,
      },
    });

export default sequelize;