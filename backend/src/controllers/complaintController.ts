import { Request, Response } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import complaintService, {
  ComplaintCreateData,
  ComplaintUpdateData,
  ComplaintStatusUpdateData,
  ComplaintAssignmentData,
  ComplaintSearchOptions,
} from '../services/complaintService.js';
import { ProofOfWork } from '../models/Complaint.js';

/**
 * Validation rules for creating a complaint
 */
export const validateCreateComplaint = [
  body('title')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  body('category')
    .isIn(['electrical', 'plumbing', 'maintenance', 'cleaning', 'emergency'])
    .withMessage('Invalid category'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'critical'])
    .withMessage('Invalid priority'),
  body('location.block')
    .trim()
    .notEmpty()
    .withMessage('Location block is required'),
  body('location.floor')
    .isInt({ min: 0 })
    .withMessage('Floor must be a non-negative integer'),
  body('location.room')
    .optional()
    .trim(),
  body('location.area')
    .optional()
    .trim(),
  body('attachments')
    .optional()
    .isArray()
    .withMessage('Attachments must be an array'),
  body('attachments.*')
    .optional()
    .isString()
    .withMessage('Each attachment must be a string'),
  body('isEmergency')
    .optional()
    .isBoolean()
    .withMessage('isEmergency must be a boolean'),
  body('voiceTranscript')
    .optional()
    .trim(),
];

/**
 * Validation rules for updating a complaint
 */
export const validateUpdateComplaint = [
  param('id').isUUID().withMessage('Invalid complaint ID'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  body('category')
    .optional()
    .isIn(['electrical', 'plumbing', 'maintenance', 'cleaning', 'emergency'])
    .withMessage('Invalid category'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'critical'])
    .withMessage('Invalid priority'),
  body('location.block')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Location block cannot be empty'),
  body('location.floor')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Floor must be a non-negative integer'),
];

/**
 * Validation rules for updating complaint status
 */
export const validateUpdateStatus = [
  param('id').isUUID().withMessage('Invalid complaint ID'),
  body('status')
    .isIn(['pending', 'assigned', 'in_progress', 'completed', 'resolved', 'rejected'])
    .withMessage('Invalid status'),
  body('assignedTo')
    .optional()
    .isUUID()
    .withMessage('Invalid assigned user ID'),
  body('proofOfWork.images')
    .optional()
    .isArray()
    .withMessage('Proof images must be an array'),
  body('proofOfWork.description')
    .optional()
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Proof description must be between 1 and 1000 characters'),
];

/**
 * Validation rules for assigning a complaint
 */
export const validateAssignComplaint = [
  param('id').isUUID().withMessage('Invalid complaint ID'),
  body('assignedTo')
    .isUUID()
    .withMessage('Invalid assigned user ID'),
  body('estimatedResolutionTime')
    .optional()
    .isInt({ min: 1, max: 168 })
    .withMessage('Estimated resolution time must be between 1 and 168 hours'),
];

/**
 * Validation rules for submitting proof of work
 */
export const validateProofOfWork = [
  param('id').isUUID().withMessage('Invalid complaint ID'),
  body('images')
    .isArray({ min: 1 })
    .withMessage('At least one image is required'),
  body('images.*')
    .isString()
    .withMessage('Each image must be a string'),
  body('description')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Description must be between 1 and 1000 characters'),
];

/**
 * Validation rules for search and filtering
 */
export const validateSearchComplaints = [
  query('search').optional().trim(),
  query('status').optional().isString(),
  query('category').optional().isString(),
  query('priority').optional().isString(),
  query('isEmergency').optional().isBoolean(),
  query('assignedTo').optional().isUUID(),
  query('userId').optional().isUUID(),
  query('sortBy').optional().isString(),
  query('sortOrder').optional().isIn(['ASC', 'DESC']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

class ComplaintController {
  /**
   * Create a new complaint
   */
  async createComplaint(req: Request, res: Response): Promise<void> {
    try {
      // Check validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid input data',
            details: errors.array(),
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const complaintData: ComplaintCreateData = {
        userId: req.user!.userId,
        title: req.body.title,
        description: req.body.description,
        category: req.body.category,
        priority: req.body.priority,
        location: req.body.location,
        attachments: req.body.attachments,
        isEmergency: req.body.isEmergency,
        voiceTranscript: req.body.voiceTranscript,
      };

      const complaint = await complaintService.createComplaint(complaintData);

      res.status(201).json({
        success: true,
        data: {
          complaint,
        },
        message: 'Complaint created successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get complaint by ID
   */
  async getComplaintById(req: Request, res: Response): Promise<void> {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid complaint ID',
            details: errors.array(),
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const { id } = req.params;
      const complaint = await complaintService.getComplaintById(id);

      if (!complaint) {
        res.status(404).json({
          success: false,
          error: {
            code: 'COMPLAINT_NOT_FOUND',
            message: 'Complaint not found',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      // Check if user has permission to view this complaint
      const userRole = req.user!.role;
      const userId = req.user!.userId;

      if (userRole === 'resident' && complaint.userId !== userId) {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'You can only view your own complaints',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      if (userRole === 'worker' && complaint.assignedTo !== userId) {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'You can only view complaints assigned to you',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          complaint,
        },
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Search and filter complaints
   */
  async searchComplaints(req: Request, res: Response): Promise<void> {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid search parameters',
            details: errors.array(),
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const userRole = req.user!.role;
      const userId = req.user!.userId;

      // Build search options
      const searchOptions: ComplaintSearchOptions = {
        search: req.query.search as string,
        sortBy: (req.query.sortBy as string) || 'createdAt',
        sortOrder: (req.query.sortOrder as 'ASC' | 'DESC') || 'DESC',
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        filters: {},
      };

      // Parse filters
      if (req.query.status) {
        searchOptions.filters!.status = (req.query.status as string).split(',');
      }
      if (req.query.category) {
        searchOptions.filters!.category = (req.query.category as string).split(',');
      }
      if (req.query.priority) {
        searchOptions.filters!.priority = (req.query.priority as string).split(',');
      }
      if (req.query.isEmergency !== undefined) {
        searchOptions.filters!.isEmergency = req.query.isEmergency === 'true';
      }
      if (req.query.assignedTo) {
        searchOptions.filters!.assignedTo = req.query.assignedTo as string;
      }

      // Apply role-based filtering
      if (userRole === 'resident') {
        searchOptions.filters!.userId = userId;
      } else if (userRole === 'worker') {
        searchOptions.filters!.assignedTo = userId;
      }
      // Admin can see all complaints

      const result = await complaintService.searchComplaints(searchOptions);

      res.status(200).json({
        success: true,
        data: result,
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update complaint details
   */
  async updateComplaint(req: Request, res: Response): Promise<void> {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid input data',
            details: errors.array(),
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const { id } = req.params;
      const userId = req.user!.userId;
      const userRole = req.user!.role;

      // Get existing complaint to check permissions
      const existingComplaint = await complaintService.getComplaintById(id, false);
      if (!existingComplaint) {
        res.status(404).json({
          success: false,
          error: {
            code: 'COMPLAINT_NOT_FOUND',
            message: 'Complaint not found',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      // Check permissions
      if (userRole === 'resident' && existingComplaint.userId !== userId) {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'You can only update your own complaints',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      // Residents can only update pending complaints
      if (userRole === 'resident' && existingComplaint.status !== 'pending') {
        res.status(403).json({
          success: false,
          error: {
            code: 'COMPLAINT_NOT_EDITABLE',
            message: 'You can only edit pending complaints',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const updateData: ComplaintUpdateData = {};
      if (req.body.title) updateData.title = req.body.title;
      if (req.body.description) updateData.description = req.body.description;
      if (req.body.category) updateData.category = req.body.category;
      if (req.body.priority) updateData.priority = req.body.priority;
      if (req.body.location) updateData.location = req.body.location;
      if (req.body.attachments) updateData.attachments = req.body.attachments;

      const complaint = await complaintService.updateComplaint(id, updateData, userId);

      res.status(200).json({
        success: true,
        data: {
          complaint,
        },
        message: 'Complaint updated successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update complaint status
   */
  async updateComplaintStatus(req: Request, res: Response): Promise<void> {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid input data',
            details: errors.array(),
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const { id } = req.params;
      const userId = req.user!.userId;
      const userRole = req.user!.role;

      // Get existing complaint to check permissions
      const existingComplaint = await complaintService.getComplaintById(id, false);
      if (!existingComplaint) {
        res.status(404).json({
          success: false,
          error: {
            code: 'COMPLAINT_NOT_FOUND',
            message: 'Complaint not found',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      // Check permissions based on role and status
      if (userRole === 'worker' && existingComplaint.assignedTo !== userId) {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'You can only update status of complaints assigned to you',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      if (userRole === 'resident') {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'Residents cannot update complaint status',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const statusData: ComplaintStatusUpdateData = {
        status: req.body.status,
      };

      if (req.body.assignedTo) {
        statusData.assignedTo = req.body.assignedTo;
      }

      if (req.body.proofOfWork) {
        statusData.proofOfWork = req.body.proofOfWork;
      }

      if (req.body.status === 'resolved') {
        statusData.resolvedAt = new Date();
      }

      const complaint = await complaintService.updateComplaintStatus(id, statusData, userId);

      res.status(200).json({
        success: true,
        data: {
          complaint,
        },
        message: 'Complaint status updated successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Assign complaint to a worker
   */
  async assignComplaint(req: Request, res: Response): Promise<void> {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid input data',
            details: errors.array(),
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const { id } = req.params;
      const userId = req.user!.userId;
      const userRole = req.user!.role;

      // Only admins can assign complaints
      if (userRole !== 'admin') {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'Only administrators can assign complaints',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const assignmentData: ComplaintAssignmentData = {
        assignedTo: req.body.assignedTo,
        estimatedResolutionTime: req.body.estimatedResolutionTime,
      };

      const complaint = await complaintService.assignComplaint(id, assignmentData, userId);

      if (!complaint) {
        res.status(404).json({
          success: false,
          error: {
            code: 'COMPLAINT_NOT_FOUND',
            message: 'Complaint not found',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          complaint,
        },
        message: 'Complaint assigned successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Submit proof of work
   */
  async submitProofOfWork(req: Request, res: Response): Promise<void> {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid input data',
            details: errors.array(),
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const { id } = req.params;
      const userId = req.user!.userId;
      const userRole = req.user!.role;

      // Get existing complaint to check permissions
      const existingComplaint = await complaintService.getComplaintById(id, false);
      if (!existingComplaint) {
        res.status(404).json({
          success: false,
          error: {
            code: 'COMPLAINT_NOT_FOUND',
            message: 'Complaint not found',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      // Only assigned workers can submit proof
      if (userRole === 'worker' && existingComplaint.assignedTo !== userId) {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'You can only submit proof for complaints assigned to you',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      if (userRole === 'resident') {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'Residents cannot submit proof of work',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const proofData: ProofOfWork = {
        images: req.body.images,
        description: req.body.description,
        submittedAt: new Date(),
      };

      const complaint = await complaintService.submitProofOfWork(id, proofData, userId);

      res.status(200).json({
        success: true,
        data: {
          complaint,
        },
        message: 'Proof of work submitted successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get complaint history
   */
  async getComplaintHistory(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user!.userId;
      const userRole = req.user!.role;

      // Get complaint to check permissions
      const complaint = await complaintService.getComplaintById(id, false);
      if (!complaint) {
        res.status(404).json({
          success: false,
          error: {
            code: 'COMPLAINT_NOT_FOUND',
            message: 'Complaint not found',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      // Check permissions
      if (userRole === 'resident' && complaint.userId !== userId) {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'You can only view history of your own complaints',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      if (userRole === 'worker' && complaint.assignedTo !== userId) {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'You can only view history of complaints assigned to you',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const history = await complaintService.getComplaintHistory(id);

      res.status(200).json({
        success: true,
        data: {
          history,
        },
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get complaint statistics
   */
  async getComplaintStats(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;
      const userRole = req.user!.role;

      let filters = {};

      // Apply role-based filtering
      if (userRole === 'resident') {
        filters = { userId };
      } else if (userRole === 'worker') {
        filters = { assignedTo: userId };
      }
      // Admin can see all stats

      const stats = await complaintService.getComplaintStats(filters);

      res.status(200).json({
        success: true,
        data: {
          stats,
        },
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete a complaint
   */
  async deleteComplaint(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user!.userId;
      const userRole = req.user!.role;

      // Get existing complaint to check permissions
      const existingComplaint = await complaintService.getComplaintById(id, false);
      if (!existingComplaint) {
        res.status(404).json({
          success: false,
          error: {
            code: 'COMPLAINT_NOT_FOUND',
            message: 'Complaint not found',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      // Check permissions
      if (userRole === 'resident' && existingComplaint.userId !== userId) {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'You can only delete your own complaints',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      if (userRole === 'worker') {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'Workers cannot delete complaints',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const deleted = await complaintService.deleteComplaint(id, userId);

      if (!deleted) {
        res.status(400).json({
          success: false,
          error: {
            code: 'DELETION_FAILED',
            message: 'Complaint could not be deleted',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Complaint deleted successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }
}

export default new ComplaintController();