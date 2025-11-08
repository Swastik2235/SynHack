import NotificationPreference from '../models/NotificationPreference.js';
import User from '../models/User.js';

export interface PreferenceUpdateData {
  notificationType: 'complaint_update' | 'task_assigned' | 'emergency_alert' | 'system_announcement' | 'proof_submitted' | 'work_approved' | 'work_rejected' | 'all';
  channels?: {
    push?: boolean;
    email?: boolean;
    sms?: boolean;
  };
  isEnabled?: boolean;
  quietHours?: {
    enabled: boolean;
    startTime: string;
    endTime: string;
    timezone: string;
  };
  emergencyOverride?: boolean;
}

export interface BulkPreferenceUpdate {
  channels?: {
    push?: boolean;
    email?: boolean;
    sms?: boolean;
  };
  isEnabled?: boolean;
  quietHours?: {
    enabled: boolean;
    startTime: string;
    endTime: string;
    timezone: string;
  };
  emergencyOverride?: boolean;
}

class NotificationPreferenceService {
  /**
   * Get user's notification preferences
   */
  async getUserPreferences(userId: string): Promise<NotificationPreference[]> {
    const preferences = await NotificationPreference.findAll({
      where: { userId },
      order: [['notificationType', 'ASC']],
    });

    // If no preferences exist, create default ones
    if (preferences.length === 0) {
      return await this.createDefaultPreferences(userId);
    }

    return preferences;
  }

  /**
   * Get user's preference for a specific notification type
   */
  async getUserPreference(
    userId: string, 
    notificationType: 'complaint_update' | 'task_assigned' | 'emergency_alert' | 'system_announcement' | 'proof_submitted' | 'work_approved' | 'work_rejected' | 'all'
  ): Promise<NotificationPreference | null> {
    return await NotificationPreference.findOne({
      where: { userId, notificationType },
    });
  }

  /**
   * Update user's notification preference
   */
  async updatePreference(
    userId: string,
    preferenceData: PreferenceUpdateData
  ): Promise<NotificationPreference> {
    const [preference, created] = await NotificationPreference.findOrCreate({
      where: {
        userId,
        notificationType: preferenceData.notificationType,
      },
      defaults: {
        userId,
        notificationType: preferenceData.notificationType,
        channels: preferenceData.channels || { push: true, email: true, sms: false },
        isEnabled: preferenceData.isEnabled ?? true,
        quietHours: preferenceData.quietHours,
        emergencyOverride: preferenceData.emergencyOverride ?? true,
      },
    });

    if (!created) {
      // Update existing preference
      const updateData: any = {};
      
      if (preferenceData.channels) {
        updateData.channels = { ...preference.channels, ...preferenceData.channels };
      }
      
      if (preferenceData.isEnabled !== undefined) {
        updateData.isEnabled = preferenceData.isEnabled;
      }
      
      if (preferenceData.quietHours !== undefined) {
        updateData.quietHours = preferenceData.quietHours;
      }
      
      if (preferenceData.emergencyOverride !== undefined) {
        updateData.emergencyOverride = preferenceData.emergencyOverride;
      }

      await preference.update(updateData);
    }

    return preference;
  }

  /**
   * Update multiple preferences for a user
   */
  async updateBulkPreferences(
    userId: string,
    updates: BulkPreferenceUpdate
  ): Promise<NotificationPreference[]> {
    const preferences = await this.getUserPreferences(userId);
    
    const updatePromises = preferences.map(async (preference) => {
      const updateData: any = {};
      
      if (updates.channels) {
        updateData.channels = { ...preference.channels, ...updates.channels };
      }
      
      if (updates.isEnabled !== undefined) {
        updateData.isEnabled = updates.isEnabled;
      }
      
      if (updates.quietHours !== undefined) {
        updateData.quietHours = updates.quietHours;
      }
      
      if (updates.emergencyOverride !== undefined) {
        updateData.emergencyOverride = updates.emergencyOverride;
      }

      if (Object.keys(updateData).length > 0) {
        await preference.update(updateData);
      }
      
      return preference;
    });

    return await Promise.all(updatePromises);
  }

  /**
   * Get effective notification channels for a user and notification type
   */
  async getEffectiveChannels(
    userId: string,
    notificationType: string,
    isEmergency: boolean = false
  ): Promise<('push' | 'email' | 'sms')[]> {
    // Get specific preference first
    let preference = await this.getUserPreference(userId, notificationType as any);
    
    // Fall back to 'all' preference if specific one doesn't exist
    if (!preference) {
      preference = await this.getUserPreference(userId, 'all');
    }

    // If no preferences exist, create defaults and use them
    if (!preference) {
      const defaultPrefs = await this.createDefaultPreferences(userId);
      preference = defaultPrefs.find(p => p.notificationType === 'all') || defaultPrefs[0];
    }

    // Check if user should receive this notification
    if (!preference.shouldReceiveNotification(notificationType, isEmergency)) {
      return [];
    }

    return preference.getEnabledChannels();
  }

  /**
   * Check if user should receive notification
   */
  async shouldReceiveNotification(
    userId: string,
    notificationType: string,
    isEmergency: boolean = false
  ): Promise<boolean> {
    const channels = await this.getEffectiveChannels(userId, notificationType, isEmergency);
    return channels.length > 0;
  }

  /**
   * Create default notification preferences for a user
   */
  async createDefaultPreferences(userId: string): Promise<NotificationPreference[]> {
    const defaultPreferences = [
      {
        userId,
        notificationType: 'complaint_update' as const,
        channels: { push: true, email: true, sms: false },
        isEnabled: true,
        emergencyOverride: true,
      },
      {
        userId,
        notificationType: 'task_assigned' as const,
        channels: { push: true, email: true, sms: true },
        isEnabled: true,
        emergencyOverride: true,
      },
      {
        userId,
        notificationType: 'emergency_alert' as const,
        channels: { push: true, email: true, sms: true },
        isEnabled: true,
        emergencyOverride: true,
      },
      {
        userId,
        notificationType: 'system_announcement' as const,
        channels: { push: true, email: false, sms: false },
        isEnabled: true,
        emergencyOverride: false,
      },
      {
        userId,
        notificationType: 'proof_submitted' as const,
        channels: { push: true, email: true, sms: false },
        isEnabled: true,
        emergencyOverride: false,
      },
      {
        userId,
        notificationType: 'work_approved' as const,
        channels: { push: true, email: false, sms: false },
        isEnabled: true,
        emergencyOverride: false,
      },
      {
        userId,
        notificationType: 'work_rejected' as const,
        channels: { push: true, email: true, sms: false },
        isEnabled: true,
        emergencyOverride: false,
      },
    ];

    const createdPreferences = await Promise.all(
      defaultPreferences.map(pref => NotificationPreference.create(pref))
    );

    return createdPreferences;
  }

  /**
   * Reset user preferences to defaults
   */
  async resetToDefaults(userId: string): Promise<NotificationPreference[]> {
    // Delete existing preferences
    await NotificationPreference.destroy({
      where: { userId },
    });

    // Create new default preferences
    return await this.createDefaultPreferences(userId);
  }

  /**
   * Enable/disable all notifications for a user
   */
  async toggleAllNotifications(userId: string, enabled: boolean): Promise<NotificationPreference[]> {
    const preferences = await this.getUserPreferences(userId);
    
    const updatePromises = preferences.map(preference => 
      preference.update({ isEnabled: enabled })
    );

    return await Promise.all(updatePromises);
  }

  /**
   * Set quiet hours for all user preferences
   */
  async setQuietHours(
    userId: string,
    quietHours: {
      enabled: boolean;
      startTime: string;
      endTime: string;
      timezone: string;
    }
  ): Promise<NotificationPreference[]> {
    const preferences = await this.getUserPreferences(userId);
    
    const updatePromises = preferences.map(preference => 
      preference.update({ quietHours })
    );

    return await Promise.all(updatePromises);
  }

  /**
   * Enable/disable emergency override for all preferences
   */
  async setEmergencyOverride(userId: string, enabled: boolean): Promise<NotificationPreference[]> {
    const preferences = await this.getUserPreferences(userId);
    
    const updatePromises = preferences.map(preference => 
      preference.update({ emergencyOverride: enabled })
    );

    return await Promise.all(updatePromises);
  }

  /**
   * Get users who should receive a specific notification
   */
  async getUsersForNotification(
    notificationType: string,
    isEmergency: boolean = false,
    userIds?: string[]
  ): Promise<{ userId: string; channels: ('push' | 'email' | 'sms')[] }[]> {
    let whereClause: any = {};
    
    if (userIds && userIds.length > 0) {
      whereClause.userId = userIds;
    }

    // Get all users if no specific user IDs provided
    const users = userIds || (await User.findAll({ 
      where: { isActive: true },
      attributes: ['id'] 
    })).map(u => u.id);

    const results = await Promise.all(
      users.map(async (userId) => {
        const channels = await this.getEffectiveChannels(userId, notificationType, isEmergency);
        return { userId, channels };
      })
    );

    // Filter out users who shouldn't receive notifications
    return results.filter(result => result.channels.length > 0);
  }

  /**
   * Get notification preferences summary for a user
   */
  async getPreferencesSummary(userId: string): Promise<{
    totalPreferences: number;
    enabledPreferences: number;
    channelsSummary: {
      push: number;
      email: number;
      sms: number;
    };
    hasQuietHours: boolean;
    emergencyOverride: boolean;
  }> {
    const preferences = await this.getUserPreferences(userId);
    
    const enabledPreferences = preferences.filter(p => p.isEnabled).length;
    
    const channelsSummary = preferences.reduce(
      (acc, pref) => {
        if (pref.isEnabled) {
          if (pref.channels.push) acc.push++;
          if (pref.channels.email) acc.email++;
          if (pref.channels.sms) acc.sms++;
        }
        return acc;
      },
      { push: 0, email: 0, sms: 0 }
    );

    const hasQuietHours = preferences.some(p => p.quietHours?.enabled);
    const emergencyOverride = preferences.every(p => p.emergencyOverride);

    return {
      totalPreferences: preferences.length,
      enabledPreferences,
      channelsSummary,
      hasQuietHours,
      emergencyOverride,
    };
  }
}

export default new NotificationPreferenceService();