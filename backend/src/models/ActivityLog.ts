import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database.js';

export interface ActivityLogAttributes {
  id: string;
  complaintId?: string;
  userId: string;
  action: string;
  entity: 'complaint' | 'user' | 'notification' | 'system';
  entityId?: string;
  previousValue?: any;
  newValue?: any;
  metadata?: any;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  timestamp: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface ActivityLogCreationAttributes extends Optional<ActivityLogAttributes, 'id' | 'createdAt' | 'updatedAt' | 'complaintId' | 'entityId' | 'previousValue' | 'newValue' | 'metadata' | 'ipAddress' | 'userAgent' | 'sessionId'> {}

class ActivityLog extends Model<ActivityLogAttributes, ActivityLogCreationAttributes> implements ActivityLogAttributes {
  public id!: string;
  public complaintId?: string;
  public userId!: string;
  public action!: string;
  public entity!: 'complaint' | 'user' | 'notification' | 'system';
  public entityId?: string;
  public previousValue?: any;
  public newValue?: any;
  public metadata?: any;
  public ipAddress?: string;
  public userAgent?: string;
  public sessionId?: string;
  public timestamp!: Date;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  // Static methods for common log types
  static async logComplaintAction(
    complaintId: string,
    userId: string,
    action: string,
    previousValue?: any,
    newValue?: any,
    metadata?: any
  ): Promise<ActivityLog> {
    return this.create({
      complaintId,
      userId,
      action,
      entity: 'complaint',
      entityId: complaintId,
      previousValue,
      newValue,
      metadata,
      timestamp: new Date(),
    });
  }

  static async logUserAction(
    userId: string,
    action: string,
    targetUserId?: string,
    previousValue?: any,
    newValue?: any,
    metadata?: any
  ): Promise<ActivityLog> {
    return this.create({
      userId,
      action,
      entity: 'user',
      entityId: targetUserId || userId,
      previousValue,
      newValue,
      metadata,
      timestamp: new Date(),
    });
  }

  static async logSystemAction(
    userId: string,
    action: string,
    metadata?: any
  ): Promise<ActivityLog> {
    return this.create({
      userId,
      action,
      entity: 'system',
      metadata,
      timestamp: new Date(),
    });
  }

  // Instance methods
  public getActionDescription(): string {
    const actionMap: Record<string, string> = {
      'complaint_created': 'Created a new complaint',
      'complaint_updated': 'Updated complaint details',
      'complaint_assigned': 'Assigned complaint to worker',
      'complaint_status_changed': 'Changed complaint status',
      'proof_submitted': 'Submitted proof of work',
      'proof_approved': 'Approved proof of work',
      'proof_rejected': 'Rejected proof of work',
      'user_login': 'Logged into the system',
      'user_logout': 'Logged out of the system',
      'user_created': 'Created new user account',
      'user_updated': 'Updated user profile',
      'notification_sent': 'Sent notification',
      'system_maintenance': 'System maintenance performed',
    };
    return actionMap[this.action] || this.action;
  }
}

ActivityLog.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    complaintId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'complaints',
        key: 'id',
      },
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    action: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 100],
      },
    },
    entity: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isIn: [['complaint', 'user', 'notification', 'system']],
      },
    },
    entityId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    previousValue: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const value = this.getDataValue('previousValue' as any);
        return value ? JSON.parse(value as string) : null;
      },
      set(value: any) {
        this.setDataValue('previousValue' as any, value ? JSON.stringify(value) : null);
      },
    },
    newValue: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const value = this.getDataValue('newValue' as any);
        return value ? JSON.parse(value as string) : null;
      },
      set(value: any) {
        this.setDataValue('newValue' as any, value ? JSON.stringify(value) : null);
      },
    },
    metadata: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const value = this.getDataValue('metadata' as any);
        return value ? JSON.parse(value as string) : null;
      },
      set(value: any) {
        this.setDataValue('metadata' as any, value ? JSON.stringify(value) : null);
      },
    },
    ipAddress: {
      type: DataTypes.INET,
      allowNull: true,
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    sessionId: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    timestamp: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'ActivityLog',
    tableName: 'activity_logs',
    indexes: [
      {
        fields: ['complaint_id'],
      },
      {
        fields: ['user_id'],
      },
      {
        fields: ['action'],
      },
      {
        fields: ['entity'],
      },
      {
        fields: ['entity_id'],
      },
      {
        fields: ['timestamp'],
      },
      {
        fields: ['created_at'],
      },
    ],
  }
);

export default ActivityLog;