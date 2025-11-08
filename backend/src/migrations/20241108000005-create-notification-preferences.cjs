'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('notification_preferences', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      notification_type: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      channels: {
        type: Sequelize.TEXT,
        allowNull: false,
        defaultValue: '{"push":true,"email":true,"sms":false}',
      },
      is_enabled: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      quiet_hours: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      emergency_override: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });

    // Add indexes
    await queryInterface.addIndex('notification_preferences', ['user_id']);
    await queryInterface.addIndex('notification_preferences', ['notification_type']);
    await queryInterface.addIndex('notification_preferences', ['is_enabled']);
    
    // Add unique constraint for user_id + notification_type
    await queryInterface.addConstraint('notification_preferences', {
      fields: ['user_id', 'notification_type'],
      type: 'unique',
      name: 'unique_user_notification_type',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('notification_preferences');
  },
};