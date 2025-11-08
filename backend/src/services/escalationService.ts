import { Op } from 'sequelize';
import Complaint from '../models/Complaint.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import emergencyDetectionService from './emergencyDetectionService.js';
import notificationService from './notificationService.js';

export interface EscalationRule {
  id: string;
  name: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  isEmergency?: boolean;
  timeThresholdMinutes: number;
  escalationActions: EscalationAction[];
  isActive: boolean;
}

export interface EscalationAction {
  type: 'notify_admins' | 'notify_senior_workers' | 'increase_priority' | 'reassign_task' | 'send_emergency_alert';
  parameters?: any;
}

export interface EscalationEvent {
  complaintId: string;
  ruleId: string;
  triggeredAt: Date;
  actions: EscalationAction[];
  reason: string;
}

class EscalationService {
  private escalationRules: EscalationRule[] = [
    {
      id: 'critical_emergency_immediate',
      name: 'Critical Emergency - Immediate Response',
      priority: 'critical',
      isEmergency: true,
      timeThresholdMinutes: 0, // Immediate
      escalationActions: [
        { type: 'send_emergency_alert' },
        { type: 'notify_admins' },
        { type: 'notify_senior_workers' },
      ],
      isActive: true,
    },
    {
      id: 'critical_15min',
      name: 'Critical Priority - 15 Minutes',
      priority: 'critical',
      timeThresholdMinutes: 15,
      escalationActions: [
        { type: 'notify_admins' },
        { type: 'notify_senior_workers' },
        { type: 'send_emergency_alert' },
      ],
      isActive: true,
    },
    {
      id: 'high_emergency_30min',
      name: 'High Priority Emergency - 30 Minutes',
      priority: 'high',
      isEmergency: true,
      timeThresholdMinutes: 30,
      escalationActions: [
        { type: 'notify_admins' },
        { type: 'increase_priority', parameters: { newPriority: 'critical' } },
      ],
      isActive: true,
    },
    {
      id: 'high_1hour',
      name: 'High Priority - 1 Hour',
      priority: 'high',
      timeThresholdMinutes: 60,
      escalationActions: [
        { type: 'notify_admins' },
        { type: 'notify_senior_workers' },
      ],
      isActive: true,
    },
    {
      id: 'medium_4hours',
      name: 'Medium Priority - 4 Hours',
      priority: 'medium',
      timeThresholdMinutes: 240,
      escalationActions: [
        { type: 'notify_admins' },
      ],
      isActive: true,
    },
    {
      id: 'low_24hours',
      name: 'Low Priority - 24 Hours',
      priority: 'low',
      timeThresholdMinutes: 1440,
      escalationActions: [
        { type: 'notify_admins' },
      ],
      isActive: true,
    },
    {
      id: 'assigned_no_progress_2hours',
      name: 'Assigned Task - No Progress in 2 Hours',
      priority: 'high',
      timeThresholdMinutes: 120,
      escalationActions: [
        { type: 'notify_admins' },
        { type: 'reassign_task' },
      ],
      isActive: true,
    },
  ];

  /**
   * Process immediate escalation for new complaints
   */
  async processImmediateEscalation(complaintId: string): Promise<EscalationEvent[]> {
    const complaint = await Complaint.findByPk(complaintId);
    if (!complaint) {
      throw new Error('Complaint not found');
    }

    const events: EscalationEvent[] = [];

    // Find applicable immediate escalation rules
    const immediateRules = this.escalationRules.filter(rule => 
      rule.isActive &&
      rule.timeThresholdMinutes === 0 &&
      rule.priority === complaint.priority &&
      (rule.isEmergency === undefined || rule.isEmergency === complaint.isEmergency)
    );

    for (const rule of immediateRules) {
      const event = await this.executeEscalationRule(complaint, rule, 'immediate_escalation');
      if (event) {
        events.push(event);
      }
    }

    return events;
  }

  /**
   * Check for complaints that need time-based escalation
   */
  async checkTimeBasedEscalation(): Promise<EscalationEvent[]> {
    const events: EscalationEvent[] = [];
    const now = new Date();

    // Get all active complaints that might need escalation
    const complaints = await Complaint.findAll({
      where: {
        status: ['pending', 'assigned', 'in_progress'],
      },
    });

    for (const complaint of complaints) {
      const applicableRules = this.getApplicableEscalationRules(complaint, now);
      
      for (const rule of applicableRules) {
        // Check if this rule has already been triggered for this complaint
        const alreadyTriggered = await this.hasRuleBeenTriggered(complaint.id, rule.id);
        
        if (!alreadyTriggered) {
          const event = await this.executeEscalationRule(complaint, rule, 'time_threshold_exceeded');
          if (event) {
            events.push(event);
          }
        }
      }
    }

    return events;
  }

  /**
   * Execute escalation rule actions
   */
  private async executeEscalationRule(
    complaint: Complaint,
    rule: EscalationRule,
    reason: string
  ): Promise<EscalationEvent | null> {
    try {
      const event: EscalationEvent = {
        complaintId: complaint.id,
        ruleId: rule.id,
        triggeredAt: new Date(),
        actions: rule.escalationActions,
        reason,
      };

      // Execute each action in the rule
      for (const action of rule.escalationActions) {
        await this.executeEscalationAction(complaint, action);
      }

      // Log the escalation event
      await ActivityLog.logComplaintAction(
        complaint.id,
        'system',
        'escalation_triggered',
        { rule: rule.name },
        {
          ruleId: rule.id,
          reason,
          actions: rule.escalationActions.map(a => a.type),
        }
      );

      return event;
    } catch (error) {
      console.error(`Failed to execute escalation rule ${rule.id} for complaint ${complaint.id}:`, error);
      return null;
    }
  }

  /**
   * Execute individual escalation action
   */
  private async executeEscalationAction(complaint: Complaint, action: EscalationAction): Promise<void> {
    switch (action.type) {
      case 'notify_admins':
        await this.notifyAdmins(complaint);
        break;

      case 'notify_senior_workers':
        await this.notifySeniorWorkers(complaint);
        break;

      case 'increase_priority':
        await this.increasePriority(complaint, action.parameters?.newPriority);
        break;

      case 'reassign_task':
        await this.reassignTask(complaint);
        break;

      case 'send_emergency_alert':
        await this.sendEmergencyAlert(complaint);
        break;

      default:
        console.warn(`Unknown escalation action type: ${action.type}`);
    }
  }

  /**
   * Notify all administrators about escalated complaint
   */
  private async notifyAdmins(complaint: Complaint): Promise<void> {
    const admins = await User.findAll({
      where: { role: 'admin', isActive: true },
      attributes: ['id'],
    });

    const title = `Complaint Escalated: ${complaint.title}`;
    const message = `Complaint #${complaint.id} has been escalated due to ${complaint.priority} priority and requires immediate attention.`;

    await notificationService.sendBulkNotification({
      userIds: admins.map(admin => admin.id),
      type: 'complaint_update',
      title,
      message,
      data: {
        complaintId: complaint.id,
        escalationType: 'admin_notification',
        priority: complaint.priority,
        isEmergency: complaint.isEmergency,
      },
      channels: ['push', 'email'],
    });
  }

  /**
   * Notify senior workers about escalated complaint
   */
  private async notifySeniorWorkers(complaint: Complaint): Promise<void> {
    // For now, notify all workers. In a real system, you'd have a senior worker designation
    const workers = await User.findAll({
      where: { role: 'worker', isActive: true },
      attributes: ['id'],
    });

    const title = `High Priority Task Available: ${complaint.title}`;
    const message = `A ${complaint.priority} priority complaint has been escalated and needs immediate attention.`;

    await notificationService.sendBulkNotification({
      userIds: workers.map(worker => worker.id),
      type: 'task_assigned',
      title,
      message,
      data: {
        complaintId: complaint.id,
        escalationType: 'senior_worker_notification',
        priority: complaint.priority,
        isEmergency: complaint.isEmergency,
        location: complaint.location,
      },
      channels: complaint.priority === 'critical' ? ['push', 'email', 'sms'] : ['push', 'email'],
    });
  }

  /**
   * Increase complaint priority
   */
  private async increasePriority(complaint: Complaint, newPriority?: string): Promise<void> {
    const priorityLevels = ['low', 'medium', 'high', 'critical'];
    const currentIndex = priorityLevels.indexOf(complaint.priority);
    
    let targetPriority = newPriority;
    if (!targetPriority && currentIndex < priorityLevels.length - 1) {
      targetPriority = priorityLevels[currentIndex + 1];
    }

    if (targetPriority && targetPriority !== complaint.priority) {
      const previousPriority = complaint.priority;
      await complaint.update({ priority: targetPriority as any });

      await ActivityLog.logComplaintAction(
        complaint.id,
        'system',
        'priority_escalated',
        { priority: previousPriority },
        { priority: targetPriority }
      );
    }
  }

  /**
   * Reassign task to another available worker
   */
  private async reassignTask(complaint: Complaint): Promise<void> {
    // Find available workers (not the currently assigned one)
    const availableWorkers = await User.findAll({
      where: {
        role: 'worker',
        isActive: true,
        id: { [Op.ne]: complaint.assignedTo || '' },
      },
      attributes: ['id', 'name'],
    });

    if (availableWorkers.length > 0) {
      // Simple assignment to first available worker
      // In a real system, you'd use more sophisticated assignment logic
      const newWorker = availableWorkers[0];
      const previousWorker = complaint.assignedTo;

      await complaint.update({
        assignedTo: newWorker.id,
        status: 'assigned',
      });

      // Notify the new worker
      await notificationService.sendTaskAssignment(complaint.id, newWorker.id);

      await ActivityLog.logComplaintAction(
        complaint.id,
        'system',
        'task_reassigned',
        { assignedTo: previousWorker },
        { assignedTo: newWorker.id, reason: 'escalation_reassignment' }
      );
    }
  }

  /**
   * Send emergency alert for escalated complaint
   */
  private async sendEmergencyAlert(complaint: Complaint): Promise<void> {
    const emergencyData = {
      complaintId: complaint.id,
      priority: complaint.priority as 'high' | 'critical',
      escalationLevel: complaint.emergencyKeywords ? 
        Math.max(...complaint.emergencyKeywords.map(keyword => {
          const config = emergencyDetectionService.getEmergencyKeywords()
            .find(config => config.keyword === keyword);
          return config?.escalationLevel || 1;
        })) : 3,
      detectedKeywords: complaint.emergencyKeywords || [],
      location: complaint.location,
    };

    await notificationService.sendEmergencyAlert(emergencyData);
  }

  /**
   * Get escalation rules applicable to a complaint at current time
   */
  private getApplicableEscalationRules(complaint: Complaint, currentTime: Date): EscalationRule[] {
    const complaintAge = currentTime.getTime() - complaint.createdAt.getTime();
    const ageInMinutes = complaintAge / (1000 * 60);

    return this.escalationRules.filter(rule => {
      // Rule must be active
      if (!rule.isActive) return false;

      // Skip immediate rules (handled separately)
      if (rule.timeThresholdMinutes === 0) return false;

      // Check if enough time has passed
      if (ageInMinutes < rule.timeThresholdMinutes) return false;

      // Check priority match
      if (rule.priority !== complaint.priority) return false;

      // Check emergency status if specified
      if (rule.isEmergency !== undefined && rule.isEmergency !== complaint.isEmergency) return false;

      return true;
    });
  }

  /**
   * Check if escalation rule has already been triggered for a complaint
   */
  private async hasRuleBeenTriggered(complaintId: string, ruleId: string): Promise<boolean> {
    const existingLog = await ActivityLog.findOne({
      where: {
        complaintId,
        action: 'escalation_triggered',
        newValue: {
          ruleId,
        } as any,
      },
    });

    return existingLog !== null;
  }

  /**
   * Get escalation rules configuration
   */
  getEscalationRules(): EscalationRule[] {
    return [...this.escalationRules];
  }

  /**
   * Update escalation rule
   */
  updateEscalationRule(ruleId: string, updates: Partial<EscalationRule>): boolean {
    const ruleIndex = this.escalationRules.findIndex(rule => rule.id === ruleId);
    
    if (ruleIndex >= 0) {
      this.escalationRules[ruleIndex] = { ...this.escalationRules[ruleIndex], ...updates };
      return true;
    }

    return false;
  }

  /**
   * Add new escalation rule
   */
  addEscalationRule(rule: EscalationRule): void {
    this.escalationRules.push(rule);
  }

  /**
   * Remove escalation rule
   */
  removeEscalationRule(ruleId: string): boolean {
    const ruleIndex = this.escalationRules.findIndex(rule => rule.id === ruleId);
    
    if (ruleIndex >= 0) {
      this.escalationRules.splice(ruleIndex, 1);
      return true;
    }

    return false;
  }

  /**
   * Get escalation events for a complaint
   */
  async getComplaintEscalationHistory(complaintId: string): Promise<any[]> {
    const escalationLogs = await ActivityLog.findAll({
      where: {
        complaintId,
        action: 'escalation_triggered',
      },
      order: [['timestamp', 'DESC']],
    });

    return escalationLogs.map(log => ({
      triggeredAt: log.timestamp,
      ruleId: log.newValue?.ruleId,
      reason: log.newValue?.reason,
      actions: log.newValue?.actions || [],
    }));
  }
}

export default new EscalationService();