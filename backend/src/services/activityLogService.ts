import ActivityLog from '../models/ActivityLog.js';
import logger from '../utils/logger.js';
import { DatabaseError } from '../utils/errors.js';

export interface ActivityLogData {
  complaintId?: string;
  userId: string;
  action: string;
  previousValue?: any;
  newValue?: any;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
  correlationId?: string | undefined;
}

class ActivityLogService {
  /**
   * Create an activity log entry
   */
  async logActivity(data: ActivityLogData): Promise<ActivityLog | null> {
    try {
      const activityLog = await ActivityLog.create({
        entity: 'complaint',
        entityId: data.complaintId,
        complaintId: data.complaintId,
        userId: data.userId,
        action: data.action,
        previousValue: data.previousValue,
        newValue: data.newValue,
        ipAddress: data.ipAddress || undefined,
        userAgent: data.userAgent || undefined,
        timestamp: new Date(),
      });

      logger.info('Activity logged', {
        activityLogId: activityLog.id,
        action: data.action,
        userId: data.userId,
        complaintId: data.complaintId,
        correlationId: data.correlationId,
      });

      return activityLog;
    } catch (error: any) {
      logger.error('Failed to create activity log', {
        action: data.action,
        userId: data.userId,
        error: error.message,
        correlationId: data.correlationId,
      });
      
      // Don't throw error - activity logging should not break the main flow
      return null;
    }
  }

  /**
   * Log complaint creation
   */
  async logComplaintCreated(
    complaintId: string,
    userId: string,
    complaintData: any,
    ipAddress?: string,
    userAgent?: string,
    correlationId?: string
  ): Promise<void> {
    await this.logActivity({
      complaintId,
      userId,
      action: 'COMPLAINT_CREATED',
      newValue: complaintData,
      ipAddress,
      userAgent,
      correlationId,
    });
  }

  /**
   * Log complaint status change
   */
  async logComplaintStatusChange(
    complaintId: string,
    userId: string,
    oldStatus: string,
    newStatus: string,
    ipAddress?: string,
    userAgent?: string,
    correlationId?: string
  ): Promise<void> {
    await this.logActivity({
      complaintId,
      userId,
      action: 'COMPLAINT_STATUS_CHANGED',
      previousValue: { status: oldStatus },
      newValue: { status: newStatus },
      ipAddress,
      userAgent,
      correlationId,
    });
  }

  /**
   * Log complaint assignment
   */
  async logComplaintAssignment(
    complaintId: string,
    userId: string,
    workerId: string,
    workerName: string,
    ipAddress?: string,
    userAgent?: string,
    correlationId?: string
  ): Promise<void> {
    await this.logActivity({
      complaintId,
      userId,
      action: 'COMPLAINT_ASSIGNED',
      newValue: { workerId, workerName },
      ipAddress,
      userAgent,
      correlationId,
    });
  }

  /**
   * Log proof of work submission
   */
  async logProofSubmitted(
    complaintId: string,
    userId: string,
    proofData: any,
    ipAddress?: string,
    userAgent?: string,
    correlationId?: string
  ): Promise<void> {
    await this.logActivity({
      complaintId,
      userId,
      action: 'PROOF_SUBMITTED',
      newValue: proofData,
      ipAddress,
      userAgent,
      correlationId,
    });
  }

  /**
   * Log proof approval
   */
  async logProofApproved(
    complaintId: string,
    userId: string,
    feedback?: string,
    ipAddress?: string,
    userAgent?: string,
    correlationId?: string
  ): Promise<void> {
    await this.logActivity({
      complaintId,
      userId,
      action: 'PROOF_APPROVED',
      newValue: { feedback },
      ipAddress,
      userAgent,
      correlationId,
    });
  }

  /**
   * Log proof rejection
   */
  async logProofRejected(
    complaintId: string,
    userId: string,
    feedback: string,
    ipAddress?: string,
    userAgent?: string,
    correlationId?: string
  ): Promise<void> {
    await this.logActivity({
      complaintId,
      userId,
      action: 'PROOF_REJECTED',
      newValue: { feedback },
      ipAddress,
      userAgent,
      correlationId,
    });
  }

  /**
   * Log complaint update
   */
  async logComplaintUpdate(
    complaintId: string,
    userId: string,
    changes: any,
    ipAddress?: string,
    userAgent?: string,
    correlationId?: string
  ): Promise<void> {
    await this.logActivity({
      complaintId,
      userId,
      action: 'COMPLAINT_UPDATED',
      newValue: changes,
      ipAddress,
      userAgent,
      correlationId,
    });
  }

  /**
   * Log complaint deletion
   */
  async logComplaintDeleted(
    complaintId: string,
    userId: string,
    complaintData: any,
    ipAddress?: string,
    userAgent?: string,
    correlationId?: string
  ): Promise<void> {
    await this.logActivity({
      complaintId,
      userId,
      action: 'COMPLAINT_DELETED',
      previousValue: complaintData,
      ipAddress,
      userAgent,
      correlationId,
    });
  }

  /**
   * Get activity logs for a complaint
   */
  async getComplaintActivityLogs(
    complaintId: string,
    options: {
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<{ logs: ActivityLog[]; total: number }> {
    try {
      const { limit = 50, offset = 0 } = options;

      const { count, rows } = await ActivityLog.findAndCountAll({
        where: { complaintId },
        order: [['timestamp', 'DESC']],
        limit,
        offset,
      });

      return {
        logs: rows,
        total: count,
      };
    } catch (error: any) {
      logger.error('Failed to fetch activity logs', {
        complaintId,
        error: error.message,
      });
      throw new DatabaseError('Failed to fetch activity logs', { complaintId });
    }
  }

  /**
   * Get activity logs for a user
   */
  async getUserActivityLogs(
    userId: string,
    options: {
      limit?: number;
      offset?: number;
      action?: string;
    } = {}
  ): Promise<{ logs: ActivityLog[]; total: number }> {
    try {
      const { limit = 50, offset = 0, action } = options;

      const whereClause: any = { userId };
      if (action) {
        whereClause.action = action;
      }

      const { count, rows } = await ActivityLog.findAndCountAll({
        where: whereClause,
        order: [['timestamp', 'DESC']],
        limit,
        offset,
      });

      return {
        logs: rows,
        total: count,
      };
    } catch (error: any) {
      logger.error('Failed to fetch user activity logs', {
        userId,
        error: error.message,
      });
      throw new DatabaseError('Failed to fetch user activity logs', { userId });
    }
  }

  /**
   * Get recent system activity
   */
  async getRecentActivity(
    options: {
      limit?: number;
      action?: string;
    } = {}
  ): Promise<ActivityLog[]> {
    try {
      const { limit = 100, action } = options;

      const whereClause: any = {};
      if (action) {
        whereClause.action = action;
      }

      const logs = await ActivityLog.findAll({
        where: whereClause,
        order: [['timestamp', 'DESC']],
        limit,
      });

      return logs;
    } catch (error: any) {
      logger.error('Failed to fetch recent activity', {
        error: error.message,
      });
      throw new DatabaseError('Failed to fetch recent activity');
    }
  }

  /**
   * Clean up old activity logs (for maintenance)
   */
  async cleanupOldLogs(daysToKeep: number = 90): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const deletedCount = await ActivityLog.destroy({
        where: {
          timestamp: {
            [require('sequelize').Op.lt]: cutoffDate,
          },
        },
      });

      logger.info('Old activity logs cleaned up', {
        deletedCount,
        cutoffDate: cutoffDate.toISOString(),
      });

      return deletedCount;
    } catch (error: any) {
      logger.error('Failed to cleanup old activity logs', {
        error: error.message,
      });
      throw new DatabaseError('Failed to cleanup old activity logs');
    }
  }
}

export default new ActivityLogService();
