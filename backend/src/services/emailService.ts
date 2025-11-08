import nodemailer from 'nodemailer';
import { NotificationAttributes } from '../models/Notification.js';
import User from '../models/User.js';
import { retryWithBackoff } from '../utils/retry.js';
import { ExternalServiceError } from '../utils/errors.js';
import logger from '../utils/logger.js';

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export interface EmailOptions {
  to: string;
  subject: string;
  html?: string;
  text?: string;
  attachments?: Array<{
    filename: string;
    path?: string;
    content?: Buffer;
    contentType?: string;
  }>;
}

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // Verify connection configuration
    this.verifyConnection();
  }

  /**
   * Verify SMTP connection
   */
  private async verifyConnection(): Promise<void> {
    try {
      await this.transporter.verify();
      logger.info('Email service connection verified');
    } catch (error) {
      logger.error('Email service connection failed', { error });
    }
  }

  /**
   * Send email notification based on notification data
   */
  async sendNotificationEmail(notification: NotificationAttributes, user: User): Promise<boolean> {
    try {
      const template = this.generateEmailTemplate(notification, user);
      
      const emailOptions: EmailOptions = {
        to: user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      };

      // Use retry mechanism for email delivery
      await retryWithBackoff(
        () => this.sendEmail(emailOptions),
        {
          maxAttempts: 3,
          delayMs: 1000,
          backoffMultiplier: 2,
          onRetry: (attempt, error) => {
            logger.warn('Retrying email send', {
              attempt,
              email: user.email,
              notificationType: notification.type,
              error: error.message,
            });
          },
        }
      );

      logger.info('Email notification sent successfully', {
        email: user.email,
        notificationType: notification.type,
        notificationId: notification.id,
      });

      return true;
    } catch (error) {
      logger.error('Failed to send notification email after retries', {
        email: user.email,
        notificationType: notification.type,
        error,
      });
      return false;
    }
  }

  /**
   * Send generic email
   */
  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      const mailOptions = {
        from: `"${process.env.EMAIL_FROM_NAME || 'VNIT Hostel Grievance System'}" <${process.env.EMAIL_FROM_ADDRESS || process.env.SMTP_USER}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
        attachments: options.attachments,
      };

      const info = await this.transporter.sendMail(mailOptions);
      
      logger.debug('Email sent', {
        messageId: info.messageId,
        to: options.to,
        subject: options.subject,
      });
    } catch (error: any) {
      logger.error('Email send failed', {
        to: options.to,
        subject: options.subject,
        error: error.message,
      });
      throw new ExternalServiceError('Email', `Failed to send email: ${error.message}`);
    }
  }

  /**
   * Generate email template based on notification type
   */
  private generateEmailTemplate(notification: NotificationAttributes, user: User): EmailTemplate {
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    
    switch (notification.type) {
      case 'complaint_update':
        return this.generateComplaintUpdateTemplate(notification, user, baseUrl);
      
      case 'task_assigned':
        return this.generateTaskAssignedTemplate(notification, user, baseUrl);
      
      case 'emergency_alert':
        return this.generateEmergencyAlertTemplate(notification, user, baseUrl);
      
      case 'proof_submitted':
        return this.generateProofSubmittedTemplate(notification, user, baseUrl);
      
      case 'work_approved':
        return this.generateWorkApprovedTemplate(notification, user, baseUrl);
      
      case 'work_rejected':
        return this.generateWorkRejectedTemplate(notification, user, baseUrl);
      
      case 'system_announcement':
        return this.generateSystemAnnouncementTemplate(notification, user, baseUrl);
      
      default:
        return this.generateGenericTemplate(notification, user, baseUrl);
    }
  }

  /**
   * Generate complaint update email template
   */
  private generateComplaintUpdateTemplate(notification: NotificationAttributes, user: User, baseUrl: string): EmailTemplate {
    const complaintId = notification.data?.complaintId;
    const newStatus = notification.data?.newStatus;
    const complaintUrl = `${baseUrl}/complaints/${complaintId}`;

    const subject = `Complaint Status Update - ${notification.title}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #2563eb; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9fafb; }
          .status-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; }
          .status-pending { background-color: #fbbf24; color: #92400e; }
          .status-assigned { background-color: #3b82f6; color: white; }
          .status-in_progress { background-color: #f59e0b; color: white; }
          .status-completed { background-color: #10b981; color: white; }
          .status-resolved { background-color: #059669; color: white; }
          .status-rejected { background-color: #ef4444; color: white; }
          .button { display: inline-block; padding: 12px 24px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 10px 0; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>VNIT Hostel Grievance System</h1>
            <p>Complaint Status Update</p>
          </div>
          <div class="content">
            <h2>Hello ${user.name},</h2>
            <p>${notification.message}</p>
            
            <div style="margin: 20px 0;">
              <strong>New Status:</strong> 
              <span class="status-badge status-${newStatus}">${newStatus?.replace('_', ' ')}</span>
            </div>
            
            ${notification.data?.assignedWorker ? `
              <p><strong>Assigned Worker:</strong> ${notification.data.assignedWorker}</p>
            ` : ''}
            
            ${notification.data?.estimatedCompletion ? `
              <p><strong>Estimated Completion:</strong> ${new Date(notification.data.estimatedCompletion).toLocaleDateString()}</p>
            ` : ''}
            
            <a href="${complaintUrl}" class="button">View Complaint Details</a>
            
            <p style="margin-top: 20px; font-size: 14px; color: #6b7280;">
              You can track the progress of your complaint and receive real-time updates through the portal.
            </p>
          </div>
          <div class="footer">
            <p>This is an automated message from VNIT Hostel Grievance System.</p>
            <p>If you have any questions, please contact the hostel administration.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      VNIT Hostel Grievance System - Complaint Status Update
      
      Hello ${user.name},
      
      ${notification.message}
      
      New Status: ${newStatus?.replace('_', ' ')}
      ${notification.data?.assignedWorker ? `Assigned Worker: ${notification.data.assignedWorker}` : ''}
      ${notification.data?.estimatedCompletion ? `Estimated Completion: ${new Date(notification.data.estimatedCompletion).toLocaleDateString()}` : ''}
      
      View complaint details: ${complaintUrl}
      
      This is an automated message from VNIT Hostel Grievance System.
    `;

    return { subject, html, text };
  }

  /**
   * Generate task assigned email template
   */
  private generateTaskAssignedTemplate(notification: NotificationAttributes, user: User, baseUrl: string): EmailTemplate {
    const complaintId = notification.data?.complaintId;
    const priority = notification.data?.priority;
    const taskUrl = `${baseUrl}/tasks/${complaintId}`;

    const subject = `New Task Assigned - ${notification.title}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #059669; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9fafb; }
          .priority-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; }
          .priority-low { background-color: #10b981; color: white; }
          .priority-medium { background-color: #f59e0b; color: white; }
          .priority-high { background-color: #ef4444; color: white; }
          .priority-critical { background-color: #dc2626; color: white; animation: blink 1s infinite; }
          .button { display: inline-block; padding: 12px 24px; background-color: #059669; color: white; text-decoration: none; border-radius: 6px; margin: 10px 0; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; }
          @keyframes blink { 0%, 50% { opacity: 1; } 51%, 100% { opacity: 0.5; } }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>VNIT Hostel Grievance System</h1>
            <p>New Task Assignment</p>
          </div>
          <div class="content">
            <h2>Hello ${user.name},</h2>
            <p>${notification.message}</p>
            
            <div style="margin: 20px 0;">
              <strong>Priority:</strong> 
              <span class="priority-badge priority-${priority}">${priority}</span>
            </div>
            
            ${notification.data?.location ? `
              <p><strong>Location:</strong> ${notification.data.location.block}, Floor ${notification.data.location.floor}${notification.data.location.room ? `, Room ${notification.data.location.room}` : ''}</p>
            ` : ''}
            
            ${notification.data?.estimatedResolutionTime ? `
              <p><strong>Expected Resolution Time:</strong> ${notification.data.estimatedResolutionTime} hours</p>
            ` : ''}
            
            ${notification.data?.isEmergency ? `
              <div style="background-color: #fef2f2; border: 1px solid #fecaca; padding: 15px; border-radius: 6px; margin: 15px 0;">
                <strong style="color: #dc2626;">⚠️ EMERGENCY TASK</strong>
                <p style="margin: 5px 0; color: #dc2626;">This task requires immediate attention!</p>
              </div>
            ` : ''}
            
            <a href="${taskUrl}" class="button">View Task Details</a>
            
            <p style="margin-top: 20px; font-size: 14px; color: #6b7280;">
              Please update the task status and submit proof of work upon completion.
            </p>
          </div>
          <div class="footer">
            <p>This is an automated message from VNIT Hostel Grievance System.</p>
            <p>For urgent issues, please contact the hostel administration immediately.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      VNIT Hostel Grievance System - New Task Assignment
      
      Hello ${user.name},
      
      ${notification.message}
      
      Priority: ${priority}
      ${notification.data?.location ? `Location: ${notification.data.location.block}, Floor ${notification.data.location.floor}${notification.data.location.room ? `, Room ${notification.data.location.room}` : ''}` : ''}
      ${notification.data?.estimatedResolutionTime ? `Expected Resolution Time: ${notification.data.estimatedResolutionTime} hours` : ''}
      ${notification.data?.isEmergency ? 'EMERGENCY TASK - Requires immediate attention!' : ''}
      
      View task details: ${taskUrl}
      
      This is an automated message from VNIT Hostel Grievance System.
    `;

    return { subject, html, text };
  }

  /**
   * Generate emergency alert email template
   */
  private generateEmergencyAlertTemplate(notification: NotificationAttributes, user: User, baseUrl: string): EmailTemplate {
    const complaintId = notification.data?.complaintId;
    const emergencyType = notification.data?.emergencyType;
    const location = notification.data?.location;
    const alertUrl = `${baseUrl}/emergency/${complaintId}`;

    const subject = `🚨 EMERGENCY ALERT - ${notification.title}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #dc2626; color: white; padding: 20px; text-align: center; animation: pulse 2s infinite; }
          .content { padding: 20px; background-color: #fef2f2; border: 2px solid #dc2626; }
          .emergency-badge { display: inline-block; padding: 8px 16px; background-color: #dc2626; color: white; border-radius: 20px; font-weight: bold; text-transform: uppercase; animation: blink 1s infinite; }
          .location-info { background-color: #fff; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #dc2626; }
          .button { display: inline-block; padding: 12px 24px; background-color: #dc2626; color: white; text-decoration: none; border-radius: 6px; margin: 10px 0; font-weight: bold; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; }
          @keyframes pulse { 0% { transform: scale(1); } 50% { transform: scale(1.05); } 100% { transform: scale(1); } }
          @keyframes blink { 0%, 50% { opacity: 1; } 51%, 100% { opacity: 0.5; } }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🚨 EMERGENCY ALERT 🚨</h1>
            <p>VNIT Hostel Grievance System</p>
          </div>
          <div class="content">
            <div style="text-align: center; margin-bottom: 20px;">
              <span class="emergency-badge">${emergencyType?.toUpperCase() || 'EMERGENCY'}</span>
            </div>
            
            <h2>IMMEDIATE ACTION REQUIRED</h2>
            <p style="font-size: 16px; font-weight: bold; color: #dc2626;">${notification.message}</p>
            
            ${location ? `
              <div class="location-info">
                <h3 style="margin-top: 0; color: #dc2626;">📍 Location Details</h3>
                <p><strong>Block:</strong> ${location.block}</p>
                <p><strong>Floor:</strong> ${location.floor}</p>
                ${location.room ? `<p><strong>Room:</strong> ${location.room}</p>` : ''}
                ${location.area ? `<p><strong>Area:</strong> ${location.area}</p>` : ''}
              </div>
            ` : ''}
            
            ${notification.data?.detectedKeywords ? `
              <p><strong>Detected Keywords:</strong> ${notification.data.detectedKeywords.join(', ')}</p>
            ` : ''}
            
            <p><strong>Escalation Level:</strong> ${notification.data?.escalationLevel || 'N/A'}/5</p>
            <p><strong>Complaint ID:</strong> ${complaintId}</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${alertUrl}" class="button">RESPOND TO EMERGENCY</a>
            </div>
            
            <div style="background-color: #fff; padding: 15px; border-radius: 6px; border: 1px solid #dc2626;">
              <h4 style="color: #dc2626; margin-top: 0;">Emergency Response Protocol:</h4>
              <ol style="margin: 0;">
                <li>Assess the situation immediately</li>
                <li>Ensure safety of all residents</li>
                <li>Contact emergency services if required</li>
                <li>Update the system with response actions</li>
              </ol>
            </div>
          </div>
          <div class="footer">
            <p style="color: #dc2626; font-weight: bold;">This is a critical emergency alert from VNIT Hostel Grievance System.</p>
            <p>Time is of the essence - please respond immediately.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      🚨 EMERGENCY ALERT - VNIT Hostel Grievance System 🚨
      
      IMMEDIATE ACTION REQUIRED
      
      ${notification.message}
      
      Location Details:
      ${location ? `Block: ${location.block}, Floor: ${location.floor}${location.room ? `, Room: ${location.room}` : ''}${location.area ? `, Area: ${location.area}` : ''}` : 'Location not specified'}
      
      ${notification.data?.detectedKeywords ? `Detected Keywords: ${notification.data.detectedKeywords.join(', ')}` : ''}
      Escalation Level: ${notification.data?.escalationLevel || 'N/A'}/5
      Complaint ID: ${complaintId}
      
      Emergency Response Protocol:
      1. Assess the situation immediately
      2. Ensure safety of all residents
      3. Contact emergency services if required
      4. Update the system with response actions
      
      Respond to emergency: ${alertUrl}
      
      This is a critical emergency alert - please respond immediately.
    `;

    return { subject, html, text };
  }

  /**
   * Generate proof submitted email template
   */
  private generateProofSubmittedTemplate(notification: NotificationAttributes, user: User, baseUrl: string): EmailTemplate {
    const complaintId = notification.data?.complaintId;
    const workerName = notification.data?.workerName;
    const reviewUrl = `${baseUrl}/admin/complaints/${complaintId}/review`;

    const subject = `Proof of Work Submitted - ${notification.title}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #7c3aed; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9fafb; }
          .button { display: inline-block; padding: 12px 24px; background-color: #7c3aed; color: white; text-decoration: none; border-radius: 6px; margin: 10px 0; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>VNIT Hostel Grievance System</h1>
            <p>Proof of Work Submitted</p>
          </div>
          <div class="content">
            <h2>Hello ${user.name},</h2>
            <p>${notification.message}</p>
            
            ${workerName ? `<p><strong>Submitted by:</strong> ${workerName}</p>` : ''}
            <p><strong>Complaint ID:</strong> ${complaintId}</p>
            
            <a href="${reviewUrl}" class="button">Review Proof of Work</a>
            
            <p style="margin-top: 20px; font-size: 14px; color: #6b7280;">
              Please review the submitted proof and approve or reject the work completion.
            </p>
          </div>
          <div class="footer">
            <p>This is an automated message from VNIT Hostel Grievance System.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      VNIT Hostel Grievance System - Proof of Work Submitted
      
      Hello ${user.name},
      
      ${notification.message}
      
      ${workerName ? `Submitted by: ${workerName}` : ''}
      Complaint ID: ${complaintId}
      
      Review proof of work: ${reviewUrl}
      
      This is an automated message from VNIT Hostel Grievance System.
    `;

    return { subject, html, text };
  }

  /**
   * Generate work approved email template
   */
  private generateWorkApprovedTemplate(notification: NotificationAttributes, user: User, baseUrl: string): EmailTemplate {
    const complaintId = notification.data?.complaintId;
    const complaintUrl = `${baseUrl}/complaints/${complaintId}`;

    const subject = `Work Approved - ${notification.title}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #10b981; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f0fdf4; }
          .success-badge { display: inline-block; padding: 8px 16px; background-color: #10b981; color: white; border-radius: 20px; font-weight: bold; }
          .button { display: inline-block; padding: 12px 24px; background-color: #10b981; color: white; text-decoration: none; border-radius: 6px; margin: 10px 0; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>VNIT Hostel Grievance System</h1>
            <p>Work Completion Approved</p>
          </div>
          <div class="content">
            <div style="text-align: center; margin-bottom: 20px;">
              <span class="success-badge">✅ APPROVED</span>
            </div>
            
            <h2>Hello ${user.name},</h2>
            <p>${notification.message}</p>
            
            <p><strong>Complaint ID:</strong> ${complaintId}</p>
            
            ${notification.data?.feedback ? `
              <div style="background-color: #fff; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #10b981;">
                <h4 style="margin-top: 0;">Feedback:</h4>
                <p style="margin-bottom: 0;">${notification.data.feedback}</p>
              </div>
            ` : ''}
            
            <a href="${complaintUrl}" class="button">View Complaint Details</a>
            
            <p style="margin-top: 20px; font-size: 14px; color: #059669;">
              Thank you for your excellent work! The complaint has been marked as resolved.
            </p>
          </div>
          <div class="footer">
            <p>This is an automated message from VNIT Hostel Grievance System.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      VNIT Hostel Grievance System - Work Completion Approved
      
      Hello ${user.name},
      
      ${notification.message}
      
      Complaint ID: ${complaintId}
      
      ${notification.data?.feedback ? `Feedback: ${notification.data.feedback}` : ''}
      
      View complaint details: ${complaintUrl}
      
      Thank you for your excellent work!
      
      This is an automated message from VNIT Hostel Grievance System.
    `;

    return { subject, html, text };
  }

  /**
   * Generate work rejected email template
   */
  private generateWorkRejectedTemplate(notification: NotificationAttributes, user: User, baseUrl: string): EmailTemplate {
    const complaintId = notification.data?.complaintId;
    const taskUrl = `${baseUrl}/tasks/${complaintId}`;

    const subject = `Work Requires Revision - ${notification.title}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #f59e0b; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #fffbeb; }
          .warning-badge { display: inline-block; padding: 8px 16px; background-color: #f59e0b; color: white; border-radius: 20px; font-weight: bold; }
          .button { display: inline-block; padding: 12px 24px; background-color: #f59e0b; color: white; text-decoration: none; border-radius: 6px; margin: 10px 0; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>VNIT Hostel Grievance System</h1>
            <p>Work Requires Revision</p>
          </div>
          <div class="content">
            <div style="text-align: center; margin-bottom: 20px;">
              <span class="warning-badge">⚠️ REVISION REQUIRED</span>
            </div>
            
            <h2>Hello ${user.name},</h2>
            <p>${notification.message}</p>
            
            <p><strong>Complaint ID:</strong> ${complaintId}</p>
            
            ${notification.data?.feedback ? `
              <div style="background-color: #fff; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #f59e0b;">
                <h4 style="margin-top: 0;">Feedback for Improvement:</h4>
                <p style="margin-bottom: 0;">${notification.data.feedback}</p>
              </div>
            ` : ''}
            
            <a href="${taskUrl}" class="button">View Task & Resubmit</a>
            
            <p style="margin-top: 20px; font-size: 14px; color: #d97706;">
              Please address the feedback and resubmit your proof of work.
            </p>
          </div>
          <div class="footer">
            <p>This is an automated message from VNIT Hostel Grievance System.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      VNIT Hostel Grievance System - Work Requires Revision
      
      Hello ${user.name},
      
      ${notification.message}
      
      Complaint ID: ${complaintId}
      
      ${notification.data?.feedback ? `Feedback for Improvement: ${notification.data.feedback}` : ''}
      
      View task and resubmit: ${taskUrl}
      
      Please address the feedback and resubmit your proof of work.
      
      This is an automated message from VNIT Hostel Grievance System.
    `;

    return { subject, html, text };
  }

  /**
   * Generate system announcement email template
   */
  private generateSystemAnnouncementTemplate(notification: NotificationAttributes, user: User, baseUrl: string): EmailTemplate {
    const subject = `System Announcement - ${notification.title}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #6366f1; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9fafb; }
          .button { display: inline-block; padding: 12px 24px; background-color: #6366f1; color: white; text-decoration: none; border-radius: 6px; margin: 10px 0; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>VNIT Hostel Grievance System</h1>
            <p>System Announcement</p>
          </div>
          <div class="content">
            <h2>Hello ${user.name},</h2>
            <p>${notification.message}</p>
            
            ${notification.data?.actionRequired ? `
              <div style="background-color: #dbeafe; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #3b82f6;">
                <h4 style="margin-top: 0;">Action Required:</h4>
                <p style="margin-bottom: 0;">${notification.data.actionRequired}</p>
              </div>
            ` : ''}
            
            ${notification.data?.link ? `
              <a href="${notification.data.link}" class="button">Learn More</a>
            ` : ''}
          </div>
          <div class="footer">
            <p>This is an automated message from VNIT Hostel Grievance System.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      VNIT Hostel Grievance System - System Announcement
      
      Hello ${user.name},
      
      ${notification.message}
      
      ${notification.data?.actionRequired ? `Action Required: ${notification.data.actionRequired}` : ''}
      ${notification.data?.link ? `Learn More: ${notification.data.link}` : ''}
      
      This is an automated message from VNIT Hostel Grievance System.
    `;

    return { subject, html, text };
  }

  /**
   * Generate generic email template
   */
  private generateGenericTemplate(notification: NotificationAttributes, user: User, baseUrl: string): EmailTemplate {
    const subject = notification.title;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #374151; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9fafb; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>VNIT Hostel Grievance System</h1>
          </div>
          <div class="content">
            <h2>Hello ${user.name},</h2>
            <p>${notification.message}</p>
          </div>
          <div class="footer">
            <p>This is an automated message from VNIT Hostel Grievance System.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      VNIT Hostel Grievance System
      
      Hello ${user.name},
      
      ${notification.message}
      
      This is an automated message from VNIT Hostel Grievance System.
    `;

    return { subject, html, text };
  }
}

export default new EmailService();