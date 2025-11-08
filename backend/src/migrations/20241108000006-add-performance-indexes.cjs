'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Add composite indexes for frequently queried combinations
    
    // Complaints table - composite indexes for common query patterns
    await queryInterface.addIndex('complaints', ['status', 'priority'], {
      name: 'idx_complaints_status_priority',
    });

    await queryInterface.addIndex('complaints', ['status', 'created_at'], {
      name: 'idx_complaints_status_created',
    });

    await queryInterface.addIndex('complaints', ['user_id', 'status'], {
      name: 'idx_complaints_user_status',
    });

    await queryInterface.addIndex('complaints', ['assigned_to', 'status'], {
      name: 'idx_complaints_assigned_status',
    });

    await queryInterface.addIndex('complaints', ['is_emergency', 'status'], {
      name: 'idx_complaints_emergency_status',
    });

    await queryInterface.addIndex('complaints', ['category', 'status'], {
      name: 'idx_complaints_category_status',
    });

    // Notifications table - composite indexes
    await queryInterface.addIndex('notifications', ['user_id', 'is_read'], {
      name: 'idx_notifications_user_read',
    });

    await queryInterface.addIndex('notifications', ['user_id', 'created_at'], {
      name: 'idx_notifications_user_created',
    });

    await queryInterface.addIndex('notifications', ['delivery_status', 'retry_count'], {
      name: 'idx_notifications_delivery_retry',
    });

    // Activity logs table - composite indexes
    await queryInterface.addIndex('activity_logs', ['complaint_id', 'timestamp'], {
      name: 'idx_activity_logs_complaint_time',
    });

    await queryInterface.addIndex('activity_logs', ['user_id', 'timestamp'], {
      name: 'idx_activity_logs_user_time',
    });

    // Users table - additional indexes
    await queryInterface.addIndex('users', ['role', 'is_active'], {
      name: 'idx_users_role_active',
    });

    await queryInterface.addIndex('users', ['hostel_block', 'role'], {
      name: 'idx_users_block_role',
    });
  },

  async down(queryInterface, Sequelize) {
    // Remove all added indexes
    await queryInterface.removeIndex('complaints', 'idx_complaints_status_priority');
    await queryInterface.removeIndex('complaints', 'idx_complaints_status_created');
    await queryInterface.removeIndex('complaints', 'idx_complaints_user_status');
    await queryInterface.removeIndex('complaints', 'idx_complaints_assigned_status');
    await queryInterface.removeIndex('complaints', 'idx_complaints_emergency_status');
    await queryInterface.removeIndex('complaints', 'idx_complaints_category_status');
    
    await queryInterface.removeIndex('notifications', 'idx_notifications_user_read');
    await queryInterface.removeIndex('notifications', 'idx_notifications_user_created');
    await queryInterface.removeIndex('notifications', 'idx_notifications_delivery_retry');
    
    await queryInterface.removeIndex('activity_logs', 'idx_activity_logs_complaint_time');
    await queryInterface.removeIndex('activity_logs', 'idx_activity_logs_user_time');
    
    await queryInterface.removeIndex('users', 'idx_users_role_active');
    await queryInterface.removeIndex('users', 'idx_users_block_role');
  }
};
