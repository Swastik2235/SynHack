import { Request, Response } from 'express';
import { param } from 'express-validator';
import path from 'path';
import fileService from '../services/fileService.js';

class FileController {
  /**
   * Get file metadata
   */
  async getFileMetadata(req: Request, res: Response): Promise<void> {
    try {
      const { filename } = req.params;
      const { type } = req.query; // 'complaint' or 'proof'

      // Determine directory based on type
      let filePath: string;
      if (type === 'proof') {
        filePath = path.join('uploads/proof-of-work', filename);
      } else {
        filePath = path.join('uploads/complaints', filename);
      }

      // Validate file path
      if (!fileService.validateFilePath(filePath)) {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_FILE_PATH',
            message: 'Invalid file path',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      // Get metadata
      const metadata = await fileService.getFileMetadata(filePath);

      if (!metadata.exists) {
        res.status(404).json({
          success: false,
          error: {
            code: 'FILE_NOT_FOUND',
            message: 'File not found',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          metadata,
        },
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get storage statistics
   */
  async getStorageStats(req: Request, res: Response): Promise<void> {
    try {
      const userRole = req.user!.role;

      // Only admins can view storage stats
      if (userRole !== 'admin') {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'Only administrators can view storage statistics',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const stats = await fileService.getStorageStats();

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
   * Cleanup old files (admin only)
   */
  async cleanupOldFiles(req: Request, res: Response): Promise<void> {
    try {
      const userRole = req.user!.role;

      // Only admins can trigger cleanup
      if (userRole !== 'admin') {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'Only administrators can trigger file cleanup',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const { maxAge } = req.body;
      const maxAgeMs = maxAge ? maxAge * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;

      await fileService.cleanupOldFiles(maxAgeMs);

      res.status(200).json({
        success: true,
        message: 'Old files cleaned up successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Enforce retention policy (admin only)
   */
  async enforceRetentionPolicy(req: Request, res: Response): Promise<void> {
    try {
      const userRole = req.user!.role;

      // Only admins can enforce retention policy
      if (userRole !== 'admin') {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'Only administrators can enforce retention policy',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const { retentionDays } = req.body;
      const days = retentionDays || 90;

      const result = await fileService.enforceRetentionPolicy(days);

      res.status(200).json({
        success: true,
        data: {
          deletedCount: result.deletedCount,
          freedSpace: result.freedSpace,
        },
        message: `Retention policy enforced: ${result.deletedCount} files deleted`,
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete a specific file (admin only)
   */
  async deleteFile(req: Request, res: Response): Promise<void> {
    try {
      const userRole = req.user!.role;

      // Only admins can delete files directly
      if (userRole !== 'admin') {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'Only administrators can delete files',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      const { filename } = req.params;
      const { type } = req.body;

      // Determine directory based on type
      let filePath: string;
      if (type === 'proof') {
        filePath = path.join('uploads/proof-of-work', filename);
      } else {
        filePath = path.join('uploads/complaints', filename);
      }

      const deleted = await fileService.secureDeleteFile(filePath);

      if (!deleted) {
        res.status(400).json({
          success: false,
          error: {
            code: 'DELETION_FAILED',
            message: 'File could not be deleted',
            timestamp: new Date(),
            requestId: req.headers['x-request-id'] || 'unknown',
          },
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'File deleted successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }
}

export default new FileController();
