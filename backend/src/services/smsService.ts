import twilio from 'twilio';
import { NotificationAttributes } from '../models/Notification.js';
import User from '../models/User.js';
import { retryWithBackoff } from '../utils/retry.js';
import { ExternalServiceError } from '../utils/errors.js';
import logger from '../utils/logger.js';

export interface SMSOptions {
  to: string;
  message: string;
  priority?: 'normal' | 'high' | 'critical';
}

class SMSService {
  private client: twilio.Twilio | null = null;
  private fromNumber: string;

  constructor() {
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER || '';
    
    // Only initialize Twilio if credentials are properly configured
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    
    if (accountSid && authToken && accountSid.startsWith('AC')) {
      try {
        this.client = twilio(accountSid, authToken);
        logger.info('SMS service initialized with Twilio');
      } catch (error) {
        logger.error('Failed to initialize Twilio client', { error });
        this.client = null;
      }
    } else {
      logger.warn('SMS service not configured - Twilio credentials missing or invalid');
      this.client = null;
    }
  }

  /**
   * Send SMS notification based on notification data
   */
  async sendNotificationSMS(notification: NotificationAttributes, user: User): Promise<boolean> {
    if (!this.client) {
      logger.warn('SMS service not configured, skipping SMS notification');
      return false;
    }

    try {
      const message = this.generateSMSMessage(notification, user);
      const priority = this.getSMSPriority(notification);
      
      // Use retry mechanism for SMS delivery
      await retryWithBackoff(
        () => this.sendSMS({
          to: user.phone,
          message,
          priority,
        }),
        {
          maxAttempts: 3,
          delayMs: 1000,
          backoffMultiplier: 2,
          onRetry: (attempt, error) => {
            logger.warn('Retrying SMS send', {
              attempt,
              phone: user.phone,
              notificationType: notification.type,
              error: error.message,
            });
          },
        }
      );

      logger.info('SMS notification sent successfully', {
        phone: user.phone,
        notificationType: notification.type,
        notificationId: notification.id,
      });

      return true;
    } catch (error) {
      logger.error('Failed to send SMS notification after retries', {
        phone: user.phone,
        notificationType: notification.type,
        error,
      });
      return false;
    }
  }

  /**
   * Send SMS message
   */
  async sendSMS(options: SMSOptions): Promise<void> {
    if (!this.client) {
      throw new ExternalServiceError('SMS', 'SMS service not configured');
    }

    if (!options.to) {
      throw new Error('Phone number is required');
    }

    try {
      // Format phone number (ensure it starts with country code)
      const formattedPhone = this.formatPhoneNumber(options.to);

      const messageOptions: any = {
        body: options.message,
        from: this.fromNumber,
        to: formattedPhone,
      };

      // Set priority for critical messages
      if (options.priority === 'critical') {
        messageOptions.priority = 'high';
      }

      const message = await this.client.messages.create(messageOptions);
      
      logger.debug('SMS sent', {
        messageSid: message.sid,
        to: formattedPhone,
        priority: options.priority,
      });
    } catch (error: any) {
      logger.error('SMS send failed', {
        to: options.to,
        error: error.message,
      });
      throw new ExternalServiceError('SMS', `Failed to send SMS: ${error.message}`);
    }
  }

  /**
   * Send emergency SMS alert
   */
  async sendEmergencyAlert(
    phoneNumbers: string[],
    alertMessage: string,
    location?: { block: string; floor: number; room?: string }
  ): Promise<void> {
    if (!this.client) {
      logger.warn('SMS service not configured, skipping emergency SMS alerts');
      return;
    }

    const locationText = location 
      ? `Location: ${location.block}, Floor ${location.floor}${location.room ? `, Room ${location.room}` : ''}`
      : '';

    const fullMessage = `🚨 EMERGENCY ALERT 🚨\n${alertMessage}\n${locationText}\nRespond immediately!`;

    const sendPromises = phoneNumbers.map(phone => 
      retryWithBackoff(
        () => this.sendSMS({
          to: phone,
          message: fullMessage,
          priority: 'critical',
        }),
        {
          maxAttempts: 3,
          delayMs: 500,
          onRetry: (attempt, error) => {
            logger.warn('Retrying emergency SMS', {
              attempt,
              phone,
              error: error.message,
            });
          },
        }
      ).catch(error => {
        logger.error('Failed to send emergency SMS after retries', {
          phone,
          error,
        });
      })
    );

    await Promise.allSettled(sendPromises);
  }

  /**
   * Send bulk SMS notifications
   */
  async sendBulkSMS(phoneNumbers: string[], message: string, priority: 'normal' | 'high' | 'critical' = 'normal'): Promise<void> {
    if (!this.client) {
      logger.warn('SMS service not configured, skipping bulk SMS');
      return;
    }

    const sendPromises = phoneNumbers.map(phone => 
      retryWithBackoff(
        () => this.sendSMS({
          to: phone,
          message,
          priority,
        }),
        {
          maxAttempts: 2,
          delayMs: 500,
        }
      ).catch(error => {
        logger.error('Failed to send bulk SMS after retries', {
          phone,
          error,
        });
      })
    );

    await Promise.allSettled(sendPromises);
  }

  /**
   * Generate SMS message based on notification type
   */
  private generateSMSMessage(notification: NotificationAttributes, user: User): string {
    const maxLength = 160; // Standard SMS length
    
    switch (notification.type) {
      case 'emergency_alert':
        return this.generateEmergencySMS(notification);
      
      case 'task_assigned':
        return this.generateTaskAssignedSMS(notification);
      
      case 'complaint_update':
        return this.generateComplaintUpdateSMS(notification);
      
      case 'work_approved':
        return `✅ Work approved for complaint ${notification.data?.complaintId}. Well done!`;
      
      case 'work_rejected':
        return `⚠️ Work needs revision for complaint ${notification.data?.complaintId}. Check feedback.`;
      
      case 'proof_submitted':
        return `📋 Proof submitted for complaint ${notification.data?.complaintId}. Please review.`;
      
      default:
        // Truncate generic messages to fit SMS length
        const message = `${notification.title}: ${notification.message}`;
        return message.length > maxLength 
          ? message.substring(0, maxLength - 3) + '...'
          : message;
    }
  }

  /**
   * Generate emergency SMS message
   */
  private generateEmergencySMS(notification: NotificationAttributes): string {
    const location = notification.data?.location;
    const emergencyType = notification.data?.emergencyType;
    const keywords = notification.data?.detectedKeywords;
    
    let message = '🚨 EMERGENCY';
    
    if (emergencyType) {
      message += ` - ${emergencyType.toUpperCase()}`;
    }
    
    if (location) {
      message += `\nLocation: ${location.block}, Floor ${location.floor}`;
      if (location.room) message += `, Room ${location.room}`;
    }
    
    if (keywords && keywords.length > 0) {
      message += `\nKeywords: ${keywords.slice(0, 2).join(', ')}`;
    }
    
    message += `\nComplaint: ${notification.data?.complaintId}`;
    message += '\nRespond immediately!';
    
    return message;
  }

  /**
   * Generate task assigned SMS message
   */
  private generateTaskAssignedSMS(notification: NotificationAttributes): string {
    const priority = notification.data?.priority;
    const location = notification.data?.location;
    const isEmergency = notification.data?.isEmergency;
    
    let message = isEmergency ? '🚨 URGENT TASK' : '📋 New Task';
    
    if (priority) {
      message += ` (${priority.toUpperCase()})`;
    }
    
    if (location) {
      message += `\nLocation: ${location.block}, Floor ${location.floor}`;
    }
    
    message += `\nID: ${notification.data?.complaintId}`;
    message += '\nCheck app for details';
    
    return message;
  }

  /**
   * Generate complaint update SMS message
   */
  private generateComplaintUpdateSMS(notification: NotificationAttributes): string {
    const status = notification.data?.newStatus;
    const complaintId = notification.data?.complaintId;
    
    let message = '📝 Complaint Update';
    
    if (status) {
      message += `\nStatus: ${status.replace('_', ' ').toUpperCase()}`;
    }
    
    if (complaintId) {
      message += `\nID: ${complaintId}`;
    }
    
    message += '\nCheck app for details';
    
    return message;
  }

  /**
   * Get SMS priority based on notification
   */
  private getSMSPriority(notification: NotificationAttributes): 'normal' | 'high' | 'critical' {
    if (notification.type === 'emergency_alert' || notification.priority === 'critical') {
      return 'critical';
    }
    
    if (notification.priority === 'high' || notification.data?.isEmergency) {
      return 'high';
    }
    
    return 'normal';
  }

  /**
   * Format phone number to international format
   */
  private formatPhoneNumber(phone: string): string {
    // Remove all non-digit characters
    const cleaned = phone.replace(/\D/g, '');
    
    // If it's an Indian number (10 digits), add country code
    if (cleaned.length === 10) {
      return `+91${cleaned}`;
    }
    
    // If it already has country code but no +, add it
    if (cleaned.length > 10 && !phone.startsWith('+')) {
      return `+${cleaned}`;
    }
    
    // Return as is if it already has proper format
    return phone;
  }

  /**
   * Validate phone number format
   */
  validatePhoneNumber(phone: string): boolean {
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  }

  /**
   * Get SMS delivery status (if supported by provider)
   */
  async getSMSStatus(messageSid: string): Promise<string | null> {
    if (!this.client) {
      return null;
    }

    try {
      const message = await this.client.messages(messageSid).fetch();
      return message.status;
    } catch (error) {
      logger.error('Failed to get SMS status', {
        messageSid,
        error,
      });
      return null;
    }
  }

  /**
   * Check if SMS service is available
   */
  isAvailable(): boolean {
    return this.client !== null && !!this.fromNumber;
  }

  /**
   * Get SMS service configuration status
   */
  getServiceStatus(): {
    available: boolean;
    configured: boolean;
    fromNumber: string;
  } {
    return {
      available: this.isAvailable(),
      configured: !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN),
      fromNumber: this.fromNumber,
    };
  }
}

export default new SMSService();