#!/usr/bin/env tsx

import { config } from 'dotenv';
import { dbManager } from '../utils/database.js';
import { User, Complaint, Notification, ActivityLog } from '../models/index.js';

// Load environment variables
config();

async function initializeDatabase() {
  console.log('🚀 Starting database initialization...');
  
  try {
    // Connect to database
    console.log('📡 Connecting to database...');
    await dbManager.connect();
    
    // Check database health
    console.log('🏥 Checking database health...');
    const health = await dbManager.healthCheck();
    console.log('Health status:', health);
    
    // Sync database (create tables)
    console.log('🔄 Synchronizing database schema...');
    await dbManager.syncDatabase({ alter: true });
    
    // Verify tables were created
    console.log('✅ Verifying table creation...');
    const userCount = await User.count();
    const complaintCount = await Complaint.count();
    const notificationCount = await Notification.count();
    const activityLogCount = await ActivityLog.count();
    
    console.log('📊 Database statistics:');
    console.log(`  - Users: ${userCount}`);
    console.log(`  - Complaints: ${complaintCount}`);
    console.log(`  - Notifications: ${notificationCount}`);
    console.log(`  - Activity Logs: ${activityLogCount}`);
    
    // Get connection info
    const connectionInfo = await dbManager.getConnectionInfo();
    console.log('🔗 Connection info:', connectionInfo);
    
    console.log('✅ Database initialization completed successfully!');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  } finally {
    // Close connection
    await dbManager.disconnect();
  }
}

// Run initialization if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  initializeDatabase().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

export { initializeDatabase };