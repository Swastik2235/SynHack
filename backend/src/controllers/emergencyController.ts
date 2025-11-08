import { Request, Response } from 'express';
import emergencyDetectionService from '../services/emergencyDetectionService.js';
import escalationService from '../services/escalationService.js';
import notificationService from '../services/notificationService.js';

/**
 * Analyze text for emergency content
 */
export const analyzeEmergencyContent = async (req: Request, res: Response): Promise<void> => {
  try {
    const { text } = req.body;

    if (!text || typeof text !== 'string') {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_INPUT',
          message: 'Text content is required for analysis',
        },
      });
      return;
    }

    const result = emergencyDetectionService.analyzeEmergencyContent(text);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Error analyzing emergency content:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'ANALYSIS_FAILED',
        message: 'Failed to analyze emergency content',
      },
    });
  }
};

/**
 * Process complaint for emergency detection
 */
export const processComplaintEmergency = async (req: Request, res: Response): Promise<void> => {
  try {
    const { complaintId } = req.params;

    if (!complaintId) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_INPUT',
          message: 'Complaint ID is required',
        },
      });
      return;
    }

    const result = await emergencyDetectionService.processComplaintForEmergency(complaintId);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Error processing complaint for emergency:', error);
    
    if (error instanceof Error && error.message === 'Complaint not found') {
      res.status(404).json({
        success: false,
        error: {
          code: 'COMPLAINT_NOT_FOUND',
          message: 'Complaint not found',
        },
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: {
        code: 'PROCESSING_FAILED',
        message: 'Failed to process complaint for emergency detection',
      },
    });
  }
};

/**
 * Get priority queue for complaints
 */
export const getPriorityQueue = async (req: Request, res: Response): Promise<void> => {
  try {
    const { assignedTo, block, floor, limit } = req.query;

    const filters: any = {};
    
    if (assignedTo) {
      filters.assignedTo = assignedTo as string;
    }
    
    if (block || floor) {
      filters.location = {};
      if (block) filters.location.block = block as string;
      if (floor) filters.location.floor = parseInt(floor as string);
    }
    
    if (limit) {
      filters.limit = parseInt(limit as string);
    }

    const priorityQueue = await emergencyDetectionService.getPriorityQueue(filters);

    res.json({
      success: true,
      data: {
        queue: priorityQueue,
        totalItems: priorityQueue.length,
      },
    });
  } catch (error) {
    console.error('Error getting priority queue:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'QUEUE_FETCH_FAILED',
        message: 'Failed to fetch priority queue',
      },
    });
  }
};

/**
 * Check for escalation and process
 */
export const checkEscalation = async (_req: Request, res: Response): Promise<void> => {
  try {
    const events = await escalationService.checkTimeBasedEscalation();

    res.json({
      success: true,
      data: {
        escalationEvents: events,
        processedCount: events.length,
      },
    });
  } catch (error) {
    console.error('Error checking escalation:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'ESCALATION_CHECK_FAILED',
        message: 'Failed to check for escalation',
      },
    });
  }
};

/**
 * Get emergency keywords configuration
 */
export const getEmergencyKeywords = async (_req: Request, res: Response): Promise<void> => {
  try {
    const keywords = emergencyDetectionService.getEmergencyKeywords();

    res.json({
      success: true,
      data: {
        keywords,
        totalCount: keywords.length,
      },
    });
  } catch (error) {
    console.error('Error getting emergency keywords:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'KEYWORDS_FETCH_FAILED',
        message: 'Failed to fetch emergency keywords',
      },
    });
  }
};

/**
 * Update emergency keyword configuration
 */
export const updateEmergencyKeyword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { keyword, priority, category, escalationLevel } = req.body;

    if (!keyword || !priority || !escalationLevel) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_INPUT',
          message: 'Keyword, priority, and escalation level are required',
        },
      });
      return;
    }

    const validPriorities = ['low', 'medium', 'high', 'critical'];
    const validCategories = ['electrical', 'plumbing', 'maintenance', 'cleaning', 'emergency'];

    if (!validPriorities.includes(priority)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_PRIORITY',
          message: 'Priority must be low, medium, high, or critical',
        },
      });
      return;
    }

    if (category && !validCategories.includes(category)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_CATEGORY',
          message: 'Invalid category specified',
        },
      });
      return;
    }

    if (escalationLevel < 1 || escalationLevel > 5) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_ESCALATION_LEVEL',
          message: 'Escalation level must be between 1 and 5',
        },
      });
      return;
    }

    emergencyDetectionService.updateEmergencyKeyword({
      keyword,
      priority,
      category,
      escalationLevel,
    });

    res.json({
      success: true,
      message: 'Emergency keyword updated successfully',
    });
  } catch (error) {
    console.error('Error updating emergency keyword:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'KEYWORD_UPDATE_FAILED',
        message: 'Failed to update emergency keyword',
      },
    });
  }
};

/**
 * Remove emergency keyword
 */
export const removeEmergencyKeyword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { keyword } = req.params;

    if (!keyword) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_INPUT',
          message: 'Keyword is required',
        },
      });
      return;
    }

    const removed = emergencyDetectionService.removeEmergencyKeyword(keyword);

    if (!removed) {
      res.status(404).json({
        success: false,
        error: {
          code: 'KEYWORD_NOT_FOUND',
          message: 'Emergency keyword not found',
        },
      });
      return;
    }

    res.json({
      success: true,
      message: 'Emergency keyword removed successfully',
    });
  } catch (error) {
    console.error('Error removing emergency keyword:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'KEYWORD_REMOVAL_FAILED',
        message: 'Failed to remove emergency keyword',
      },
    });
  }
};

/**
 * Get escalation rules configuration
 */
export const getEscalationRules = async (_req: Request, res: Response): Promise<void> => {
  try {
    const rules = escalationService.getEscalationRules();

    res.json({
      success: true,
      data: {
        rules,
        totalCount: rules.length,
        activeCount: rules.filter(rule => rule.isActive).length,
      },
    });
  } catch (error) {
    console.error('Error getting escalation rules:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'RULES_FETCH_FAILED',
        message: 'Failed to fetch escalation rules',
      },
    });
  }
};

/**
 * Update escalation rule
 */
export const updateEscalationRule = async (req: Request, res: Response): Promise<void> => {
  try {
    const { ruleId } = req.params;
    const updates = req.body;

    if (!ruleId) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_INPUT',
          message: 'Rule ID is required',
        },
      });
      return;
    }

    const updated = escalationService.updateEscalationRule(ruleId, updates);

    if (!updated) {
      res.status(404).json({
        success: false,
        error: {
          code: 'RULE_NOT_FOUND',
          message: 'Escalation rule not found',
        },
      });
      return;
    }

    res.json({
      success: true,
      message: 'Escalation rule updated successfully',
    });
  } catch (error) {
    console.error('Error updating escalation rule:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'RULE_UPDATE_FAILED',
        message: 'Failed to update escalation rule',
      },
    });
  }
};

/**
 * Get complaint escalation history
 */
export const getComplaintEscalationHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { complaintId } = req.params;

    if (!complaintId) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_INPUT',
          message: 'Complaint ID is required',
        },
      });
      return;
    }

    const history = await escalationService.getComplaintEscalationHistory(complaintId);

    res.json({
      success: true,
      data: {
        escalationHistory: history,
        totalEvents: history.length,
      },
    });
  } catch (error) {
    console.error('Error getting complaint escalation history:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'HISTORY_FETCH_FAILED',
        message: 'Failed to fetch escalation history',
      },
    });
  }
};

/**
 * Send test emergency alert
 */
export const sendTestEmergencyAlert = async (req: Request, res: Response): Promise<void> => {
  try {
    const { complaintId } = req.body;

    if (!complaintId) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_INPUT',
          message: 'Complaint ID is required',
        },
      });
      return;
    }

    // This is for testing purposes - in production, you'd want proper authorization
    const testAlertData = {
      complaintId,
      priority: 'critical' as const,
      escalationLevel: 5,
      detectedKeywords: ['test emergency'],
      location: {
        block: 'Test Block',
        floor: 1,
        room: 'Test Room',
      },
    };

    const notifications = await notificationService.sendEmergencyAlert(testAlertData);

    res.json({
      success: true,
      data: {
        message: 'Test emergency alert sent successfully',
        notificationsSent: notifications.length,
      },
    });
  } catch (error) {
    console.error('Error sending test emergency alert:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'ALERT_SEND_FAILED',
        message: 'Failed to send test emergency alert',
      },
    });
  }
};