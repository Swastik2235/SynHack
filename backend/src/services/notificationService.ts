import Notification from '../models/Notification.js';
import User from '../models/User.js';
import Complaint from '../models/Complaint.js';
import socketService from './socketService.js';
import emailService from './emailService.js';
import smsService from './smsService.js';
import notificationPreferenceService from './notificationPreferenceService.js';

export interface NotificationData {
  userId: string;
  type: 'complaint_update' | 'task_assigned' | 'emergency_alert' | 'system_announcement';
  title: string;
  message: string;
  data?: any;
  channels: ('push' | 'email' | 'sms')[];
}

export interface EmergencyAlertData {
  complaintId: string;
  priority: 'high' | 'critical';
  escalationLevel: number;
  detectedKeywords: string[];
  location: {
    block: string;
    floor: number;
    room?: string;
    area?: string;
  };
}

export interface BulkNotificationData {
  userIds: string[];
  type: 'complaint_update' | 'task_assigned' | 'emergency_alert' | 'system_announcement';
  title: string;
  message: string;
  data?: any;
  channels: ('push' | 'email' | 'sms')[];
}

class NotificationService {
  /**
   * Send a single notification to a user
   */
  async sendNotification(notificationData: NotificationData): Promise<Notification> {
    // Get user's effective notification channels based on preferences
    const isEmergency = notificationData.type === 'emergency_alert' || notificationData.data?.isEmergency;
    const effectiveChannels = await notificationPreferenceService.getEffectiveChannels(
      notificationData.userId,
      notificationData.type,
      isEmergency
    );

    // If user shouldn't receive this notification, skip it
    if (effectiveChannels.length === 0) {
      console.log(`Skipping notification for user ${notificationData.userId} - disabled by preferences`);
      return null as any; // Return null to indicate notification was skipped
    }

    // Use effective channels instead of requested channels
    const channelsToUse = effectiveChannels.filter(channel => 
      notificationData.channels.includes(channel)
    );

    // Create notification record
    const notification = await Notification.create({
      userId: notificationData.userId,
      type: notificationData.type,
      title: notificationData.title,
      message: notificationData.message,
      data: notificationData.data || {},
      channels: channelsToUse,
      isRead: false,
      deliveryStatus: 'pending',
      priority: notificationData.type === 'emergency_alert' ? 'critical' : 'medium',
      sentAt: new Date(),
    });

    // Send through effective channels
    await this.deliverNotification(notification, channelsToUse);

    return notification;
  }

  /**
   * Send bulk notifications to multiple users
   */
  async sendBulkNotification(bulkData: BulkNotificationData): Promise<Notification[]> {
    const notifications = await Promise.all(
      bulkData.userIds.map(userId =>
        this.sendNotification({
          userId,
          type: bulkData.type,
          title: bulkData.title,
          message: bulkData.message,
          data: bulkData.data,
          channels: bulkData.channels,
        })
      )
    );

    return notifications;
  }

  /**
   * Send emergency alert to relevant users
   */
  async sendEmergencyAlert(alertData: EmergencyAlertData): Promise<Notification[]> {
    const complaint = await Complaint.findByPk(alertData.complaintId, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'hostelBlock', 'roomNumber'],
        }
      ]
    });

    if (!complaint) {
      throw new Error('Complaint not found for emergency alert');
    }

    // Determine who should receive the alert
    const recipients = await this.getEmergencyAlertRecipients(alertData);

    // Create alert message
    const alertTitle = this.getEmergencyAlertTitle(alertData.priority, alertData.detectedKeywords);
    const alertMessage = this.getEmergencyAlertMessage(complaint, alertData);

    // Determine channels based on priority
    const channels = this.getEmergencyAlertChannels(alertData.priority, alertData.escalationLevel);

    // Send notifications
    const notifications = await this.sendBulkNotification({
      userIds: recipients.map(user => user.id),
      type: 'emergency_alert',
      title: alertTitle,
      message: alertMessage,
      data: {
        complaintId: alertData.complaintId,
        priority: alertData.priority,
        escalationLevel: alertData.escalationLevel,
        detectedKeywords: alertData.detectedKeywords,
        location: alertData.location,
        emergencyType: this.categorizeEmergencyType(alertData.detectedKeywords),
      },
      channels,
    });

    // Broadcast emergency alert in real-time to all connected users
    socketService.sendEmergencyAlert({
      id: alertData.complaintId,
      title: alertTitle,
      message: alertMessage,
      priority: alertData.priority,
      data: {
        complaintId: alertData.complaintId,
        escalationLevel: alertData.escalationLevel,
        detectedKeywords: alertData.detectedKeywords,
        location: alertData.location,
        emergencyType: this.categorizeEmergencyType(alertData.detectedKeywords),
      },
      createdAt: new Date(),
    });

    return notifications;
  }

  /**
   * Send complaint status update notification
   */
  async sendComplaintStatusUpdate(
    complaintId: string,
    newStatus: string,
    recipientId: string,
    additionalData?: any
  ): Promise<Notification> {
    const complaint = await Complaint.findByPk(complaintId);
    if (!complaint) {
      throw new Error('Complaint not found');
    }

    const title = `Complaint Status Updated`;
    const message = `Your complaint "${complaint.title}" has been updated to ${newStatus.replace('_', ' ')}`;

    return await this.sendNotification({
      userId: recipientId,
      type: 'complaint_update',
      title,
      message,
      data: {
        complaintId,
        newStatus,
        ...additionalData,
      },
      channels: ['push', 'email'],
    });
  }

  /**
   * Send task assignment notification to worker
   */
  async sendTaskAssignment(
    complaintId: string,
    workerId: string,
    estimatedResolutionTime?: number
  ): Promise<Notification> {
    const complaint = await Complaint.findByPk(complaintId);
    if (!complaint) {
      throw new Error('Complaint not found');
    }

    const title = `New Task Assigned`;
    const message = `You have been assigned a new ${complaint.priority} priority task: ${complaint.title}`;

    const channels: ('push' | 'email' | 'sms')[] = ['push', 'email'];
    
    // Add SMS for high priority tasks
    if (complaint.priority === 'high' || complaint.priority === 'critical') {
      channels.push('sms');
    }

    return await this.sendNotification({
      userId: workerId,
      type: 'task_assigned',
      title,
      message,
      data: {
        complaintId,
        priority: complaint.priority,
        isEmergency: complaint.isEmergency,
        estimatedResolutionTime,
        location: complaint.location,
      },
      channels,
    });
  }

  /**
   * Get users who should receive emergency alerts
   */
  private async getEmergencyAlertRecipients(alertData: EmergencyAlertData): Promise<User[]> {
    const recipients: User[] = [];

    // Always include admins for emergency alerts
    const admins = await User.findAll({
      where: { role: 'admin', isActive: true },
      attributes: ['id', 'name', 'email', 'phone', 'role'],
    });
    recipients.push(...admins);

    // Include workers in the same block for location-specific emergencies
    if (alertData.location.block) {
      const localWorkers = await User.findAll({
        where: {
          role: 'worker',
          isActive: true,
          hostelBlock: alertData.location.block,
        },
        attributes: ['id', 'name', 'email', 'phone', 'role', 'hostelBlock'],
      });
      recipients.push(...localWorkers);
    }

    // For critical emergencies, include all available workers
    if (alertData.priority === 'critical') {
      const allWorkers = await User.findAll({
        where: { role: 'worker', isActive: true },
        attributes: ['id', 'name', 'email', 'phone', 'role'],
      });
      recipients.push(...allWorkers);
    }

    // Remove duplicates
    const uniqueRecipients = recipients.filter((user, index, self) =>
      index === self.findIndex(u => u.id === user.id)
    );

    return uniqueRecipients;
  }

  /**
   * Generate emergency alert title based on priority and keywords
   */
  private getEmergencyAlertTitle(priority: 'high' | 'critical', keywords: string[]): string {
    const urgencyPrefix = priority === 'critical' ? '🚨 CRITICAL EMERGENCY' : '⚠️ HIGH PRIORITY ALERT';
    
    if (keywords.length > 0) {
      const primaryKeyword = keywords[0];
      return `${urgencyPrefix}: ${primaryKeyword.toUpperCase()}`;
    }
    
    return `${urgencyPrefix}: Immediate Attention Required`;
  }

  /**
   * Generate emergency alert message
   */
  private getEmergencyAlertMessage(complaint: any, alertData: EmergencyAlertData): string {
    const location = `${alertData.location.block}, Floor ${alertData.location.floor}`;
    const roomInfo = alertData.location.room ? `, Room ${alertData.location.room}` : '';
    const areaInfo = alertData.location.area ? `, ${alertData.location.area}` : '';
    
    let message = `Emergency detected at ${location}${roomInfo}${areaInfo}.\n\n`;
    message += `Issue: ${complaint.title}\n`;
    message += `Description: ${complaint.description}\n\n`;
    
    if (alertData.detectedKeywords.length > 0) {
      message += `Detected keywords: ${alertData.detectedKeywords.join(', ')}\n`;
    }
    
    message += `Escalation Level: ${alertData.escalationLevel}/5\n`;
    message += `Complaint ID: ${alertData.complaintId}`;
    
    return message;
  }

  /**
   * Determine notification channels based on emergency priority
   */
  private getEmergencyAlertChannels(priority: 'high' | 'critical', escalationLevel: number): ('push' | 'email' | 'sms')[] {
    const channels: ('push' | 'email' | 'sms')[] = ['push'];
    
    // Always include email for emergencies
    channels.push('email');
    
    // Include SMS for high escalation or critical priority
    if (priority === 'critical' || escalationLevel >= 4) {
      channels.push('sms');
    }
    
    return channels;
  }

  /**
   * Categorize emergency type based on keywords
   */
  private categorizeEmergencyType(keywords: string[]): string {
    const emergencyCategories = {
      fire: ['fire', 'smoke', 'burning smell', 'explosion'],
      medical: ['medical emergency', 'unconscious', 'bleeding', 'chest pain', 'difficulty breathing'],
      electrical: ['short circuit', 'electrical shock', 'sparks', 'power outage', 'no electricity'],
      water: ['water leakage', 'flooding', 'burst pipe', 'toilet overflow', 'sewage backup'],
      structural: ['structural damage', 'ceiling collapse', 'broken window'],
      gas: ['gas leak'],
    };

    for (const [category, categoryKeywords] of Object.entries(emergencyCategories)) {
      if (keywords.some(keyword => categoryKeywords.includes(keyword.toLowerCase()))) {
        return category;
      }
    }

    return 'general';
  }

  /**
   * Deliver notification through specified channels
   */
  private async deliverNotification(notification: Notification, channels: ('push' | 'email' | 'sms')[]): Promise<void> {
    const deliveryPromises: Promise<boolean>[] = [];
    let deliveryStatus = 'sent';

    // Get user information for email and SMS delivery
    const user = await User.findByPk(notification.userId);
    if (!user) {
      console.error(`User not found for notification: ${notification.userId}`);
      await notification.update({ deliveryStatus: 'failed' });
      return;
    }

    for (const channel of channels) {
      switch (channel) {
        case 'push':
          deliveryPromises.push(this.sendPushNotification(notification));
          break;
        case 'email':
          deliveryPromises.push(this.sendEmailNotification(notification, user));
          break;
        case 'sms':
          deliveryPromises.push(this.sendSMSNotification(notification, user));
          break;
      }
    }

    // Execute all deliveries in parallel and check results
    const results = await Promise.allSettled(deliveryPromises);
    
    // Check if any delivery failed
    const hasFailures = results.some(result => 
      result.status === 'rejected' || 
      (result.status === 'fulfilled' && result.value === false)
    );

    if (hasFailures) {
      deliveryStatus = 'failed';
      notification.retryCount += 1;
    } else {
      deliveryStatus = 'delivered';
    }

    // Update notification delivery status
    await notification.update({ 
      deliveryStatus,
      sentAt: new Date(),
    });
  }

  /**
   * Send push notification (WebSocket/Socket.IO)
   */
  private async sendPushNotification(notification: Notification): Promise<boolean> {
    try {
      socketService.sendToUser(notification.userId, notification);
      console.log(`✅ Push notification sent to user ${notification.userId}`);
      return true;
    } catch (error) {
      console.error(`❌ Failed to send push notification to user ${notification.userId}:`, error);
      return false;
    }
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(notification: Notification, user: User): Promise<boolean> {
    try {
      const success = await emailService.sendNotificationEmail(notification, user);
      if (success) {
        console.log(`✅ Email notification sent to ${user.email}`);
      } else {
        console.error(`❌ Failed to send email notification to ${user.email}`);
      }
      return success;
    } catch (error) {
      console.error(`❌ Error sending email notification to ${user.email}:`, error);
      return false;
    }
  }

  /**
   * Send SMS notification
   */
  private async sendSMSNotification(notification: Notification, user: User): Promise<boolean> {
    try {
      const success = await smsService.sendNotificationSMS(notification, user);
      if (success) {
        console.log(`✅ SMS notification sent to ${user.phone}`);
      } else {
        console.error(`❌ Failed to send SMS notification to ${user.phone}`);
      }
      return success;
    } catch (error) {
      console.error(`❌ Error sending SMS notification to ${user.phone}:`, error);
      return false;
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string, userId: string): Promise<boolean> {
    const notification = await Notification.findOne({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      return false;
    }

    await notification.update({ isRead: true });
    return true;
  }

  /**
   * Get user notifications with pagination
   */
  async getUserNotifications(
    userId: string,
    options: {
      page?: number;
      limit?: number;
      unreadOnly?: boolean;
      type?: string;
    } = {}
  ) {
    const { page = 1, limit = 20, unreadOnly = false, type } = options;
    const offset = (page - 1) * limit;

    const whereClause: any = { userId };
    
    if (unreadOnly) {
      whereClause.isRead = false;
    }
    
    if (type) {
      whereClause.type = type;
    }

    const { count, rows } = await Notification.findAndCountAll({
      where: whereClause,
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });

    return {
      notifications: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
        hasNext: page < Math.ceil(count / limit),
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Get unread notification count for user
   */
  async getUnreadCount(userId: string): Promise<number> {
    return await Notification.count({
      where: { userId, isRead: false },
    });
  }

  /**
   * Mark all notifications as read for user
   */
  async markAllAsRead(userId: string): Promise<number> {
    const [affectedCount] = await Notification.update(
      { isRead: true },
      { where: { userId, isRead: false } }
    );

    return affectedCount;
  }
}

export default new NotificationService();