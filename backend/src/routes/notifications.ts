import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import notificationService from '../services/notificationService.js';
import notificationPreferenceService from '../services/notificationPreferenceService.js';
import { body, param, query, validationResult } from 'express-validator';

const router = express.Router();

// Validation middleware
const handleValidationErrors = (req: any, res: any, next: any) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input data',
        details: errors.array(),
        timestamp: new Date(),
      },
    });
  }
  next();
};

/**
 * GET /api/v1/notifications
 * Get user's notifications with pagination
 */
router.get(
  '/',
  authenticateToken,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('unreadOnly').optional().isBoolean().withMessage('UnreadOnly must be a boolean'),
    query('type').optional().isIn(['complaint_update', 'task_assigned', 'emergency_alert', 'system_announcement', 'proof_submitted', 'work_approved', 'work_rejected']).withMessage('Invalid notification type'),
  ],
  handleValidationErrors,
  async (req: any, res: any) => {
    try {
      const userId = req.user.userId;
      const { page = 1, limit = 20, unreadOnly = false, type } = req.query;

      const result = await notificationService.getUserNotifications(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
        unreadOnly: unreadOnly === 'true',
        type,
      });

      res.json({
        success: true,
        data: result,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error fetching notifications:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'FETCH_NOTIFICATIONS_ERROR',
          message: 'Failed to fetch notifications',
          timestamp: new Date(),
        },
      });
    }
  }
);

/**
 * GET /api/v1/notifications/unread-count
 * Get unread notification count for user
 */
router.get(
  '/unread-count',
  authenticateToken,
  async (req: any, res: any) => {
    try {
      const userId = req.user.userId;
      const count = await notificationService.getUnreadCount(userId);

      res.json({
        success: true,
        data: { count },
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error fetching unread count:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'FETCH_UNREAD_COUNT_ERROR',
          message: 'Failed to fetch unread count',
          timestamp: new Date(),
        },
      });
    }
  }
);

/**
 * PUT /api/v1/notifications/:id/read
 * Mark notification as read
 */
router.put(
  '/:id/read',
  authenticateToken,
  [
    param('id').isUUID().withMessage('Invalid notification ID'),
  ],
  handleValidationErrors,
  async (req: any, res: any) => {
    try {
      const userId = req.user.userId;
      const notificationId = req.params.id;

      const success = await notificationService.markAsRead(notificationId, userId);

      if (!success) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOTIFICATION_NOT_FOUND',
            message: 'Notification not found or access denied',
            timestamp: new Date(),
          },
        });
      }

      res.json({
        success: true,
        message: 'Notification marked as read',
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error marking notification as read:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'MARK_READ_ERROR',
          message: 'Failed to mark notification as read',
          timestamp: new Date(),
        },
      });
    }
  }
);

/**
 * PUT /api/v1/notifications/mark-all-read
 * Mark all notifications as read for user
 */
router.put(
  '/mark-all-read',
  authenticateToken,
  async (req: any, res: any) => {
    try {
      const userId = req.user.userId;
      const affectedCount = await notificationService.markAllAsRead(userId);

      res.json({
        success: true,
        data: { affectedCount },
        message: 'All notifications marked as read',
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'MARK_ALL_READ_ERROR',
          message: 'Failed to mark all notifications as read',
          timestamp: new Date(),
        },
      });
    }
  }
);

/**
 * GET /api/v1/notifications/preferences
 * Get user's notification preferences
 */
router.get(
  '/preferences',
  authenticateToken,
  async (req: any, res: any) => {
    try {
      const userId = req.user.userId;
      const preferences = await notificationPreferenceService.getUserPreferences(userId);
      const summary = await notificationPreferenceService.getPreferencesSummary(userId);

      res.json({
        success: true,
        data: {
          preferences,
          summary,
        },
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error fetching notification preferences:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'FETCH_PREFERENCES_ERROR',
          message: 'Failed to fetch notification preferences',
          timestamp: new Date(),
        },
      });
    }
  }
);

/**
 * PUT /api/v1/notifications/preferences
 * Update user's notification preference
 */
router.put(
  '/preferences',
  authenticateToken,
  [
    body('notificationType').isIn(['complaint_update', 'task_assigned', 'emergency_alert', 'system_announcement', 'proof_submitted', 'work_approved', 'work_rejected', 'all']).withMessage('Invalid notification type'),
    body('channels').optional().isObject().withMessage('Channels must be an object'),
    body('channels.push').optional().isBoolean().withMessage('Push channel must be a boolean'),
    body('channels.email').optional().isBoolean().withMessage('Email channel must be a boolean'),
    body('channels.sms').optional().isBoolean().withMessage('SMS channel must be a boolean'),
    body('isEnabled').optional().isBoolean().withMessage('IsEnabled must be a boolean'),
    body('quietHours').optional().isObject().withMessage('Quiet hours must be an object'),
    body('quietHours.enabled').optional().isBoolean().withMessage('Quiet hours enabled must be a boolean'),
    body('quietHours.startTime').optional().matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Start time must be in HH:MM format'),
    body('quietHours.endTime').optional().matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('End time must be in HH:MM format'),
    body('quietHours.timezone').optional().isString().withMessage('Timezone must be a string'),
    body('emergencyOverride').optional().isBoolean().withMessage('Emergency override must be a boolean'),
  ],
  handleValidationErrors,
  async (req: any, res: any) => {
    try {
      const userId = req.user.userId;
      const preferenceData = req.body;

      const preference = await notificationPreferenceService.updatePreference(userId, preferenceData);

      res.json({
        success: true,
        data: preference,
        message: 'Notification preference updated successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error updating notification preference:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'UPDATE_PREFERENCE_ERROR',
          message: 'Failed to update notification preference',
          timestamp: new Date(),
        },
      });
    }
  }
);

/**
 * PUT /api/v1/notifications/preferences/bulk
 * Update multiple notification preferences
 */
router.put(
  '/preferences/bulk',
  authenticateToken,
  [
    body('channels').optional().isObject().withMessage('Channels must be an object'),
    body('channels.push').optional().isBoolean().withMessage('Push channel must be a boolean'),
    body('channels.email').optional().isBoolean().withMessage('Email channel must be a boolean'),
    body('channels.sms').optional().isBoolean().withMessage('SMS channel must be a boolean'),
    body('isEnabled').optional().isBoolean().withMessage('IsEnabled must be a boolean'),
    body('quietHours').optional().isObject().withMessage('Quiet hours must be an object'),
    body('emergencyOverride').optional().isBoolean().withMessage('Emergency override must be a boolean'),
  ],
  handleValidationErrors,
  async (req: any, res: any) => {
    try {
      const userId = req.user.userId;
      const updates = req.body;

      const preferences = await notificationPreferenceService.updateBulkPreferences(userId, updates);

      res.json({
        success: true,
        data: preferences,
        message: 'Notification preferences updated successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error updating bulk notification preferences:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'UPDATE_BULK_PREFERENCES_ERROR',
          message: 'Failed to update notification preferences',
          timestamp: new Date(),
        },
      });
    }
  }
);

/**
 * POST /api/v1/notifications/preferences/reset
 * Reset user's notification preferences to defaults
 */
router.post(
  '/preferences/reset',
  authenticateToken,
  async (req: any, res: any) => {
    try {
      const userId = req.user.userId;
      const preferences = await notificationPreferenceService.resetToDefaults(userId);

      res.json({
        success: true,
        data: preferences,
        message: 'Notification preferences reset to defaults',
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error resetting notification preferences:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'RESET_PREFERENCES_ERROR',
          message: 'Failed to reset notification preferences',
          timestamp: new Date(),
        },
      });
    }
  }
);

/**
 * PUT /api/v1/notifications/preferences/toggle-all
 * Enable/disable all notifications for user
 */
router.put(
  '/preferences/toggle-all',
  authenticateToken,
  [
    body('enabled').isBoolean().withMessage('Enabled must be a boolean'),
  ],
  handleValidationErrors,
  async (req: any, res: any) => {
    try {
      const userId = req.user.userId;
      const { enabled } = req.body;

      const preferences = await notificationPreferenceService.toggleAllNotifications(userId, enabled);

      res.json({
        success: true,
        data: preferences,
        message: `All notifications ${enabled ? 'enabled' : 'disabled'}`,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error toggling all notifications:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'TOGGLE_ALL_ERROR',
          message: 'Failed to toggle all notifications',
          timestamp: new Date(),
        },
      });
    }
  }
);

/**
 * PUT /api/v1/notifications/preferences/quiet-hours
 * Set quiet hours for all user preferences
 */
router.put(
  '/preferences/quiet-hours',
  authenticateToken,
  [
    body('enabled').isBoolean().withMessage('Enabled must be a boolean'),
    body('startTime').if(body('enabled').equals(true)).matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Start time must be in HH:MM format'),
    body('endTime').if(body('enabled').equals(true)).matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('End time must be in HH:MM format'),
    body('timezone').if(body('enabled').equals(true)).isString().withMessage('Timezone must be a string'),
  ],
  handleValidationErrors,
  async (req: any, res: any) => {
    try {
      const userId = req.user.userId;
      const quietHours = req.body;

      const preferences = await notificationPreferenceService.setQuietHours(userId, quietHours);

      res.json({
        success: true,
        data: preferences,
        message: 'Quiet hours updated successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error setting quiet hours:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SET_QUIET_HOURS_ERROR',
          message: 'Failed to set quiet hours',
          timestamp: new Date(),
        },
      });
    }
  }
);

export default router;