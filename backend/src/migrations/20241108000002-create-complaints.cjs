'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('complaints', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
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
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      category: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      priority: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'medium',
      },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'pending',
      },
      location: {
        type: Sequelize.TEXT, // Store JSON as TEXT for SQLite
        allowNull: false,
      },
      attachments: {
        type: Sequelize.TEXT, // Store JSON array as TEXT for SQLite
        allowNull: false,
        defaultValue: '[]',
      },
      assigned_to: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      proof_of_work: {
        type: Sequelize.TEXT, // Store JSON as TEXT for SQLite
        allowNull: true,
      },
      is_emergency: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      voice_transcript: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      emergency_keywords: {
        type: Sequelize.TEXT, // Store JSON array as TEXT for SQLite
        allowNull: true,
      },
      estimated_resolution_time: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      actual_resolution_time: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      resolved_at: {
        type: Sequelize.DATE,
        allowNull: true,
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
    await queryInterface.addIndex('complaints', ['user_id']);
    await queryInterface.addIndex('complaints', ['assigned_to']);
    await queryInterface.addIndex('complaints', ['status']);
    await queryInterface.addIndex('complaints', ['priority']);
    await queryInterface.addIndex('complaints', ['category']);
    await queryInterface.addIndex('complaints', ['is_emergency']);
    await queryInterface.addIndex('complaints', ['created_at']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('complaints');
  },
};