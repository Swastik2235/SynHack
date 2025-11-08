import { Router } from 'express';
import { param, body } from 'express-validator';
import fileController from '../controllers/fileController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

// All file routes require authentication
router.use(authenticateToken);

/**
 * @route   GET /api/files/:filename/metadata
 * @desc    Get file metadata
 * @access  Authenticated users
 */
router.get(
  '/:filename/metadata',
  [param('filename').notEmpty().withMessage('Filename is required')],
  asyncHandler(fileController.getFileMetadata)
);

/**
 * @route   GET /api/files/storage/stats
 * @desc    Get storage statistics
 * @access  Admins only
 */
router.get(
  '/storage/stats',
  requireAdmin,
  asyncHandler(fileController.getStorageStats)
);

/**
 * @route   POST /api/files/cleanup
 * @desc    Cleanup old files
 * @access  Admins only
 */
router.post(
  '/cleanup',
  requireAdmin,
  [body('maxAge').optional().isInt({ min: 1 }).withMessage('Max age must be a positive integer')],
  asyncHandler(fileController.cleanupOldFiles)
);

/**
 * @route   POST /api/files/retention
 * @desc    Enforce retention policy
 * @access  Admins only
 */
router.post(
  '/retention',
  requireAdmin,
  [
    body('retentionDays')
      .optional()
      .isInt({ min: 1, max: 365 })
      .withMessage('Retention days must be between 1 and 365'),
  ],
  asyncHandler(fileController.enforceRetentionPolicy)
);

/**
 * @route   DELETE /api/files/:filename
 * @desc    Delete a specific file
 * @access  Admins only
 */
router.delete(
  '/:filename',
  requireAdmin,
  [
    param('filename').notEmpty().withMessage('Filename is required'),
    body('type').isIn(['complaint', 'proof']).withMessage('Type must be complaint or proof'),
  ],
  asyncHandler(fileController.deleteFile)
);

export default router;
