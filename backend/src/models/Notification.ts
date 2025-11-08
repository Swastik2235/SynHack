import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database.js';

export interface NotificationAttributes {
  id: string;
  userId: string;
  type: 'complaint_update' | 'task_assigned' | 'emergency_alert' | 'system_announcement' | 'proof_submitted' | 'work_approved' | 'work_rejected';
  title: string;
  message: string;
  data: any;
  channels: ('push' | 'email' | 'sms')[];
  isRead: boolean;
  readAt?: Date;
  sentAt?: Date;
  deliveryStatus: 'pending' | 'sent' | 'delivered' | 'failed';
  retryCount: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface NotificationCreationAttributes extends Optional<NotificationAttributes, 'id' | 'createdAt' | 'updatedAt' | 'readAt' | 'sentAt' | 'retryCount' | 'expiresAt'> {}

class Notification extends Model<NotificationAttributes, NotificationCreationAttributes> implements NotificationAttributes {
  public id!: string;
  public userId!: string;
  public type!: 'complaint_update' | 'task_assigned' | 'emergency_alert' | 'system_announcement' | 'proof_submitted' | 'work_approved' | 'work_rejected';
  public title!: string;
  public message!: string;
  public data!: any;
  public channels!: ('push' | 'email' | 'sms')[];
  public isRead!: boolean;
  public readAt?: Date;
  public sentAt?: Date;
  public deliveryStatus!: 'pending' | 'sent' | 'delivered' | 'failed';
  public retryCount!: number;
  public priority!: 'low' | 'medium' | 'high' | 'critical';
  public expiresAt?: Date;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  // Instance methods
  public markAsRead(): void {
    this.isRead = true;
    this.readAt = new Date();
  }

  public markAsSent(): void {
    this.deliveryStatus = 'sent';
    this.sentAt = new Date();
  }

  public markAsDelivered(): void {
    this.deliveryStatus = 'delivered';
  }

  public markAsFailed(): void {
    this.deliveryStatus = 'failed';
    this.retryCount += 1;
  }

  public canRetry(): boolean {
    return this.retryCount < 3 && this.deliveryStatus === 'failed';
  }

  public isExpired(): boolean {
    return this.expiresAt ? new Date() > this.expiresAt : false;
  }
}

Notification.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    type: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isIn: [['complaint_update', 'task_assigned', 'emergency_alert', 'system_announcement', 'proof_submitted', 'work_approved', 'work_rejected']],
      },
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 200],
      },
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 1000],
      },
    },
    data: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: '{}',
      get() {
        const value = this.getDataValue('data' as any);
        return value ? JSON.parse(value as string) : {};
      },
      set(value: Record<string, any>) {
        this.setDataValue('data' as any, JSON.stringify(value));
      },
    },
    channels: {
      type: DataTypes.JSON, // Changed from ARRAY to JSON for SQLite compatibility
      allowNull: false,
      defaultValue: ['push'],
      validate: {
        notEmpty: true,
      },
    },
    isRead: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    readAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    sentAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    deliveryStatus: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'pending',
      validate: {
        isIn: [['pending', 'sent', 'delivered', 'failed']],
      },
    },
    retryCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
        max: 5,
      },
    },
    priority: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'medium',
      validate: {
        isIn: [['low', 'medium', 'high', 'critical']],
      },
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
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
    modelName: 'Notification',
    tableName: 'notifications',
    indexes: [
      {
        fields: ['user_id'],
      },
      {
        fields: ['type'],
      },
      {
        fields: ['is_read'],
      },
      {
        fields: ['delivery_status'],
      },
      {
        fields: ['priority'],
      },
      {
        fields: ['created_at'],
      },
      {
        fields: ['expires_at'],
      },
    ],
  }
);

export default Notification;