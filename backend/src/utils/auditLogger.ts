import logger from './logger.js';
import activityLogService from '../services/activityLogService.js';

export enum AuditAction {
  // Authentication
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  LOGIN_FAILED = 'LOGIN_FAILED',
  PASSWORD_RESET = 'PASSWORD_RESET',
  
  // Complaint actions
  COMPLAINT_CREATED = 'COMPLAINT_CREATED',
  COMPLAINT_UPDATED = 'COMPLAINT_UPDATED',
  COMPLAINT_DELETED = 'COMPLAINT_DELETED',
  COMPLAINT_ASSIGNED = 'COMPLAINT_ASSIGNED',
  COMPLAINT_STATUS_CHANGED = 'COMPLAINT_STATUS_CHANGED',
  
  // Proof of work
  PROOF_SUBMITTED = 'PROOF_SUBMITTED',
  PROOF_APPROVED = 'PROOF_APPROVED',
  PROOF_REJECTED = 'PROOF_REJECTED',
  
  // User management
  USER_CREATED = 'USER_CREATED',
  USER_UPDATED = 'USER_UPDATED',
  USER_DELETED = 'USER_DELETED',
  USER_ACTIVATED = 'USER_ACTIVATED',
  USER_DEACTIVATED = 'USER_DEACTIVATED',
  
  // Notifications
  NOTIFICATION_SENT = 'NOTIFICATION_SENT',
  EMERGENCY_ALERT_TRIGGERED = 'EMERGENCY_ALERT_TRIGGERED',
  
  // File operations
  FILE_UPLOADED = 'FILE_UPLOADED',
  FILE_DELETED = 'FILE_DELETED',
  
  // System
  SYSTEM_ERROR = 'SYSTEM_ERROR',
  SECURITY_VIOLATION = 'SECURITY_VIOLATION',
}

export interface AuditLogEntry {
  action: AuditAction;
  userId?: string | undefined;
  userRole?: string | undefined;
  resourceType?: string | undefined;
  resourceId?: string | undefined;
  details?: any;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
  correlationId?: string | undefined;
  success: boolean;
  errorMessage?: string | undefined;
}

class AuditLogger {
  /**
   * Log an audit event
   */
  log(entry: AuditLogEntry): void {
    const logEntry = {
      timestamp: new Date().toISOString(),
      action: entry.action,
      userId: entry.userId || 'anonymous',
      userRole: entry.userRole || 'unknown',
      resourceType: entry.resourceType,
      resourceId: entry.resourceId,
      details: entry.details,
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
      correlationId: entry.correlationId,
      success: entry.success,
      errorMessage: entry.errorMessage,
    };

    if (entry.success) {
      logger.info('Audit log', logEntry);
    } else {
      logger.warn('Audit log - Failed action', logEntry);
    }
  }

  /**
   * Log successful authentication
   */
  logLogin(userId: string, userRole: string, ipAddress?: string, correlationId?: string): void {
    this.log({
      action: AuditAction.LOGIN,
      userId,
      userRole,
      ipAddress,
      correlationId,
      success: true,
    });
  }

  /**
   * Log failed authentication attempt
   */
  logLoginFailed(email: string, reason: string, ipAddress?: string, correlationId?: string): void {
    this.log({
      action: AuditAction.LOGIN_FAILED,
      details: { email, reason },
      ipAddress,
      correlationId,
      success: false,
      errorMessage: reason,
    });
  }

  /**
   * Log complaint creation
   */
  async logComplaintCreated(
    userId: string,
    userRole: string,
    complaintId: string,
    details: any,
    ipAddress?: string,
    userAgent?: string,
    correlationId?: string
  ): Promise<void> {
    this.log({
      action: AuditAction.COMPLAINT_CREATED,
      userId,
      userRole,
      resourceType: 'complaint',
      resourceId: complaintId,
      details,
      ipAddress,
      userAgent,
      correlationId,
      success: true,
    });

    // Also log to database
    await activityLogService.logComplaintCreated(
      complaintId,
      userId,
      details,
      ipAddress,
      userAgent,
      correlationId
    );
  }

  /**
   * Log complaint status change
   */
  async logComplaintStatusChanged(
    userId: string,
    userRole: string,
    complaintId: string,
    oldStatus: string,
    newStatus: string,
    ipAddress?: string,
    userAgent?: string,
    correlationId?: string
  ): Promise<void> {
    this.log({
      action: AuditAction.COMPLAINT_STATUS_CHANGED,
      userId,
      userRole,
      resourceType: 'complaint',
      resourceId: complaintId,
      details: { oldStatus, newStatus },
      ipAddress,
      userAgent,
      correlationId,
      success: true,
    });

    // Also log to database
    await activityLogService.logComplaintStatusChange(
      complaintId,
      userId,
      oldStatus,
      newStatus,
      ipAddress,
      userAgent,
      correlationId
    );
  }

  /**
   * Log emergency alert
   */
  logEmergencyAlert(
    complaintId: string,
    priority: string,
    keywords: string[],
    correlationId?: string
  ): void {
    this.log({
      action: AuditAction.EMERGENCY_ALERT_TRIGGERED,
      resourceType: 'complaint',
      resourceId: complaintId,
      details: { priority, keywords },
      correlationId,
      success: true,
    });
  }

  /**
   * Log security violation
   */
  logSecurityViolation(
    userId: string | undefined,
    violation: string,
    details: any,
    ipAddress?: string,
    correlationId?: string
  ): void {
    this.log({
      action: AuditAction.SECURITY_VIOLATION,
      userId,
      details: { violation, ...details },
      ipAddress,
      correlationId,
      success: false,
      errorMessage: violation,
    });
  }

  /**
   * Log file upload
   */
  logFileUpload(
    userId: string,
    userRole: string,
    fileName: string,
    fileSize: number,
    resourceType: string,
    resourceId: string,
    correlationId?: string
  ): void {
    this.log({
      action: AuditAction.FILE_UPLOADED,
      userId,
      userRole,
      resourceType,
      resourceId,
      details: { fileName, fileSize },
      correlationId,
      success: true,
    });
  }
}

export default new AuditLogger();
