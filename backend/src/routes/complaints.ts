import { Router, Request, Response } from 'express';
import { param } from 'express-validator';
import complaintController, {
  validateCreateComplaint,
  validateUpdateComplaint,
  validateUpdateStatus,
  validateAssignComplaint,
  validateProofOfWork,
  validateSearchComplaints,
} from '../controllers/complaintController.js';
import { 
  authenticateToken, 
  authorizeRoles, 
  requireAdmin, 
  requireWorkerOrAdmin 
} from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import fileService from '../services/fileService.js';
import {
  cacheComplaintList,
  cacheComplaintDetails,
  cacheComplaintStats,
  invalidateComplaintCache,
} from '../middleware/cacheMiddleware.js';

const router = Router();

// All complaint routes require authentication
router.use(authenticateToken);

// Validation for complaint ID parameter
const validateComplaintId = [
  param('id').isUUID().withMessage('Invalid complaint ID'),
];

/**
 * @route   POST /api/complaints
 * @desc    Create a new complaint
 * @access  Authenticated users (residents)
 */
router.post(
  '/',
  authorizeRoles('resident', 'admin'), // Allow admins to create complaints on behalf of residents
  validateCreateComplaint,
  asyncHandler(complaintController.createComplaint)
);

/**
 * @route   GET /api/complaints
 * @desc    Search and filter complaints with pagination
 * @access  Authenticated users (role-based filtering applied)
 */
router.get(
  '/',
  validateSearchComplaints,
  cacheComplaintList,
  asyncHandler(complaintController.searchComplaints)
);

/**
 * @route   GET /api/complaints/stats
 * @desc    Get complaint statistics
 * @access  Authenticated users (role-based filtering applied)
 */
router.get(
  '/stats',
  cacheComplaintStats,
  asyncHandler(complaintController.getComplaintStats)
);

/**
 * @route   GET /api/complaints/:id
 * @desc    Get complaint by ID
 * @access  Authenticated users (role-based access control)
 */
router.get(
  '/:id',
  validateComplaintId,
  cacheComplaintDetails,
  asyncHandler(complaintController.getComplaintById)
);

/**
 * @route   PUT /api/complaints/:id
 * @desc    Update complaint details
 * @access  Complaint owner (residents) or admins
 */
router.put(
  '/:id',
  authorizeRoles('resident', 'admin'),
  validateUpdateComplaint,
  invalidateComplaintCache,
  asyncHandler(complaintController.updateComplaint)
);

/**
 * @route   PATCH /api/complaints/:id/status
 * @desc    Update complaint status
 * @access  Workers (assigned complaints only) and admins
 */
router.patch(
  '/:id/status',
  requireWorkerOrAdmin,
  validateUpdateStatus,
  invalidateComplaintCache,
  asyncHandler(complaintController.updateComplaintStatus)
);

/**
 * @route   POST /api/complaints/:id/assign
 * @desc    Assign complaint to a worker
 * @access  Admins only
 */
router.post(
  '/:id/assign',
  requireAdmin,
  validateAssignComplaint,
  invalidateComplaintCache,
  asyncHandler(complaintController.assignComplaint)
);

/**
 * @route   POST /api/complaints/:id/proof
 * @desc    Submit proof of work for a complaint
 * @access  Assigned workers and admins
 */
router.post(
  '/:id/proof',
  requireWorkerOrAdmin,
  validateProofOfWork,
  invalidateComplaintCache,
  asyncHandler(complaintController.submitProofOfWork)
);

/**
 * @route   GET /api/complaints/:id/history
 * @desc    Get complaint activity history
 * @access  Complaint stakeholders (owner, assigned worker, admins)
 */
router.get(
  '/:id/history',
  validateComplaintId,
  asyncHandler(complaintController.getComplaintHistory)
);

/**
 * @route   DELETE /api/complaints/:id
 * @desc    Delete a complaint (soft delete)
 * @access  Complaint owner (residents) or admins
 */
router.delete(
  '/:id',
  authorizeRoles('resident', 'admin'),
  validateComplaintId,
  asyncHandler(complaintController.deleteComplaint)
);

/**
 * @route   POST /api/complaints/upload/attachments
 * @desc    Upload complaint attachment files
 * @access  Authenticated users (residents and admins)
 */
router.post(
  '/upload/attachments',
  authorizeRoles('resident', 'admin'),
  fileService.createComplaintAttachmentUpload().array('attachments', 5),
  asyncHandler(async (req: Request, res: Response) => {
    try {
      if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
        res.status(400).json({
          success: false,
          error: {
            code: 'NO_FILES_UPLOADED',
            message: 'No files were uploaded',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      // Process attachments with validation and optimization
      const uploadedFiles = await fileService.processComplaintAttachments(req.files);

      res.status(200).json({
        success: true,
        data: {
          files: uploadedFiles,
        },
        message: 'Files uploaded and processed successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  })
);

/**
 * @route   POST /api/complaints/upload/proof
 * @desc    Upload proof of work images
 * @access  Workers and admins
 */
router.post(
  '/upload/proof',
  requireWorkerOrAdmin,
  fileService.createProofOfWorkUpload().array('images', 10),
  asyncHandler(async (req: Request, res: Response) => {
    try {
      if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
        res.status(400).json({
          success: false,
          error: {
            code: 'NO_FILES_UPLOADED',
            message: 'No files were uploaded',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      // Process proof of work images with optimization and thumbnail generation
      const uploadedFiles = await fileService.processProofOfWorkImages(req.files);

      res.status(200).json({
        success: true,
        data: {
          files: uploadedFiles,
        },
        message: 'Proof images uploaded and processed successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  })
);

export default router;