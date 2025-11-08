import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database.js';

export interface NotificationPreferenceAttributes {
  id: string;
  userId: string;
  notificationType: 'complaint_update' | 'task_assigned' | 'emergency_alert' | 'system_announcement' | 'proof_submitted' | 'work_approved' | 'work_rejected' | 'all';
  channels: {
    push: boolean;
    email: boolean;
    sms: boolean;
  };
  isEnabled: boolean;
  quietHours?: {
    enabled: boolean;
    startTime: string; // HH:MM format
    endTime: string;   // HH:MM format
    timezone: string;
  };
  emergencyOverride: boolean; // Always send emergency alerts regardless of other settings
  createdAt: Date;
  updatedAt: Date;
}

interface NotificationPreferenceCreationAttributes extends Optional<NotificationPreferenceAttributes, 'id' | 'createdAt' | 'updatedAt' | 'quietHours'> {}

class NotificationPreference extends Model<NotificationPreferenceAttributes, NotificationPreferenceCreationAttributes> implements NotificationPreferenceAttributes {
  public id!: string;
  public userId!: string;
  public notificationType!: 'complaint_update' | 'task_assigned' | 'emergency_alert' | 'system_announcement' | 'proof_submitted' | 'work_approved' | 'work_rejected' | 'all';
  public channels!: {
    push: boolean;
    email: boolean;
    sms: boolean;
  };
  public isEnabled!: boolean;
  public quietHours?: {
    enabled: boolean;
    startTime: string;
    endTime: string;
    timezone: string;
  };
  public emergencyOverride!: boolean;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  // Instance methods
  public isChannelEnabled(channel: 'push' | 'email' | 'sms'): boolean {
    return this.isEnabled && this.channels[channel];
  }

  public isInQuietHours(): boolean {
    if (!this.quietHours?.enabled) {
      return false;
    }

    const now = new Date();
    const currentTime = now.toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit',
      timeZone: this.quietHours.timezone || 'Asia/Kolkata'
    });

    const startTime = this.quietHours.startTime;
    const endTime = this.quietHours.endTime;

    // Handle overnight quiet hours (e.g., 22:00 to 06:00)
    if (startTime > endTime) {
      return currentTime >= startTime || currentTime <= endTime;
    }
    
    // Handle same-day quiet hours (e.g., 13:00 to 14:00)
    return currentTime >= startTime && currentTime <= endTime;
  }

  public shouldReceiveNotification(notificationType: string, isEmergency: boolean = false): boolean {
    // Always send emergency alerts if emergency override is enabled
    if (isEmergency && this.emergencyOverride) {
      return true;
    }

    // Check if notifications are enabled for this type
    if (!this.isEnabled) {
      return false;
    }

    // Check if this preference applies to the notification type
    if (this.notificationType !== 'all' && this.notificationType !== notificationType) {
      return false;
    }

    // Check quiet hours (unless it's an emergency with override)
    if (this.isInQuietHours() && !(isEmergency && this.emergencyOverride)) {
      return false;
    }

    return true;
  }

  public getEnabledChannels(): ('push' | 'email' | 'sms')[] {
    const enabledChannels: ('push' | 'email' | 'sms')[] = [];
    
    if (this.channels.push) enabledChannels.push('push');
    if (this.channels.email) enabledChannels.push('email');
    if (this.channels.sms) enabledChannels.push('sms');
    
    return enabledChannels;
  }
}

NotificationPreference.init(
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
    notificationType: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isIn: [['complaint_update', 'task_assigned', 'emergency_alert', 'system_announcement', 'proof_submitted', 'work_approved', 'work_rejected', 'all']],
      },
    },
    channels: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: '{"push":true,"email":true,"sms":false}',
      get() {
        const value = this.getDataValue('channels' as any);
        return value ? JSON.parse(value as string) : { push: true, email: true, sms: false };
      },
      set(value: NotificationChannels) {
        this.setDataValue('channels' as any, JSON.stringify(value));
      },
      validate: {
        isValidChannels(value: string) {
          const parsed = JSON.parse(value);
          if (typeof parsed !== 'object' || parsed === null) {
            throw new Error('Channels must be an object');
          }
          
          const requiredKeys = ['push', 'email', 'sms'];
          for (const key of requiredKeys) {
            if (typeof parsed[key] !== 'boolean') {
              throw new Error(`Channel ${key} must be a boolean`);
            }
          }
        },
      },
    },
    isEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    quietHours: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const value = this.getDataValue('quietHours' as any);
        return value ? JSON.parse(value as string) : null;
      },
      set(value: QuietHours | null) {
        this.setDataValue('quietHours' as any, value ? JSON.stringify(value) : null);
      },
      validate: {
        isValidQuietHours(value: any) {
          if (value === null || value === undefined) {
            return; // Optional field
          }
          
          if (typeof value !== 'object') {
            throw new Error('Quiet hours must be an object');
          }
          
          const requiredKeys = ['enabled', 'startTime', 'endTime', 'timezone'];
          for (const key of requiredKeys) {
            if (!(key in value)) {
              throw new Error(`Quiet hours must include ${key}`);
            }
          }
          
          if (typeof value.enabled !== 'boolean') {
            throw new Error('Quiet hours enabled must be a boolean');
          }
          
          const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
          if (!timeRegex.test(value.startTime) || !timeRegex.test(value.endTime)) {
            throw new Error('Start time and end time must be in HH:MM format');
          }
        },
      },
    },
    emergencyOverride: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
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
    modelName: 'NotificationPreference',
    tableName: 'notification_preferences',
    indexes: [
      {
        fields: ['user_id'],
      },
      {
        fields: ['notification_type'],
      },
      {
        fields: ['is_enabled'],
      },
      {
        unique: true,
        fields: ['user_id', 'notification_type'],
        name: 'unique_user_notification_type',
      },
    ],
  }
);

export default NotificationPreference;