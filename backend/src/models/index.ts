import sequelize from '../config/database.js';
import User from './User.js';
import Complaint from './Complaint.js';
import Notification from './Notification.js';
import NotificationPreference from './NotificationPreference.js';
import ActivityLog from './ActivityLog.js';

// Define associations
User.hasMany(Complaint, {
  foreignKey: 'userId',
  as: 'complaints',
});

Complaint.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

User.hasMany(Complaint, {
  foreignKey: 'assignedTo',
  as: 'assignedComplaints',
});

Complaint.belongsTo(User, {
  foreignKey: 'assignedTo',
  as: 'assignedWorker',
});

User.hasMany(Notification, {
  foreignKey: 'userId',
  as: 'notifications',
});

Notification.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

User.hasMany(NotificationPreference, {
  foreignKey: 'userId',
  as: 'notificationPreferences',
});

NotificationPreference.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

User.hasMany(ActivityLog, {
  foreignKey: 'userId',
  as: 'activityLogs',
});

ActivityLog.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

Complaint.hasMany(ActivityLog, {
  foreignKey: 'complaintId',
  as: 'activityLogs',
});

ActivityLog.belongsTo(Complaint, {
  foreignKey: 'complaintId',
  as: 'complaint',
});

// Export models and sequelize instance
export {
  sequelize,
  User,
  Complaint,
  Notification,
  NotificationPreference,
  ActivityLog,
};

// Database connection and sync utilities
export const connectDatabase = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    console.log('Database connection established successfully.');
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    throw error;
  }
};

export const syncDatabase = async (force = false): Promise<void> => {
  try {
    await sequelize.sync({ force });
    console.log('Database synchronized successfully.');
  } catch (error) {
    console.error('Error synchronizing database:', error);
    throw error;
  }
};

export const closeDatabaseConnection = async (): Promise<void> => {
  try {
    await sequelize.close();
    console.log('Database connection closed.');
  } catch (error) {
    console.error('Error closing database connection:', error);
    throw error;
  }
};