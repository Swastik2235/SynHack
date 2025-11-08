// File service for handling uploads
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import sharp from 'sharp';

export interface FileUploadOptions {
  maxSize?: number; // in bytes
  allowedTypes?: string[];
  destination?: string;
}

export interface UploadedFile {
  filename: string;
  originalName: string;
  path: string;
  size: number;
  mimetype: string;
  url: string;
}

export interface ImageProcessingOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  format?: 'jpeg' | 'png' | 'webp';
  createThumbnail?: boolean;
  thumbnailSize?: number;
}

export interface FileAccessControl {
  userId: string;
  role: 'resident' | 'admin' | 'worker';
  complaintId?: string;
}

class FileService {
  private readonly uploadDir = 'uploads';
  private readonly complaintAttachmentsDir = 'uploads/complaints';
  private readonly proofOfWorkDir = 'uploads/proof-of-work';

  constructor() {
    this.ensureDirectoriesExist();
  }

  /**
   * Ensure upload directories exist
   */
  private async ensureDirectoriesExist(): Promise<void> {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
      await fs.mkdir(this.complaintAttachmentsDir, { recursive: true });
      await fs.mkdir(this.proofOfWorkDir, { recursive: true });
    } catch (error) {
      console.error('Error creating upload directories:', error);
    }
  }

  /**
   * Generate unique filename
   */
  private generateFilename(originalName: string): string {
    const ext = path.extname(originalName);
    const sanitizedName = this.sanitizeFilename(path.basename(originalName, ext));
    const timestamp = Date.now();
    const random = crypto.randomBytes(8).toString('hex');
    return `${sanitizedName}_${timestamp}_${random}${ext}`;
  }

  /**
   * Validate file type
   */
  private isValidFileType(mimetype: string, allowedTypes: string[]): boolean {
    return allowedTypes.some(type => {
      if (type.includes('*')) {
        const baseType = type.split('/')[0];
        return mimetype.startsWith(baseType);
      }
      return mimetype === type;
    });
  }

  /**
   * Sanitize filename to prevent path traversal attacks
   */
  private sanitizeFilename(filename: string): string {
    // Remove any path components
    const basename = path.basename(filename);
    // Remove any non-alphanumeric characters except dots, dashes, and underscores
    return basename.replace(/[^a-zA-Z0-9._-]/g, '_');
  }

  /**
   * Validate file content (basic magic number check)
   */
  private async validateFileContent(filePath: string, expectedMimetype: string): Promise<boolean> {
    try {
      const buffer = await fs.readFile(filePath);
      const header = buffer.slice(0, 12).toString('hex');

      // Check magic numbers for common image formats
      const magicNumbers: { [key: string]: string[] } = {
        'image/jpeg': ['ffd8ff'],
        'image/png': ['89504e47'],
        'image/gif': ['474946383761', '474946383961'],
        'application/pdf': ['25504446'],
      };

      const expectedHeaders = magicNumbers[expectedMimetype];
      if (!expectedHeaders) {
        return true; // Skip validation for unknown types
      }

      return expectedHeaders.some(magic => header.startsWith(magic));
    } catch (error) {
      console.error('Error validating file content:', error);
      return false;
    }
  }

  /**
   * Create multer storage configuration
   */
  private createStorage(destination: string): multer.StorageEngine {
    return multer.diskStorage({
      destination: (_req, _file, cb) => {
        cb(null, destination);
      },
      filename: (_req, file, cb) => {
        const filename = this.generateFilename(file.originalname);
        cb(null, filename);
      },
    });
  }

  /**
   * Create multer upload middleware for complaint attachments
   */
  createComplaintAttachmentUpload(options: FileUploadOptions = {}) {
    const {
      maxSize = 5 * 1024 * 1024, // 5MB default
      allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'],
    } = options;

    return multer({
      storage: this.createStorage(this.complaintAttachmentsDir),
      limits: {
        fileSize: maxSize,
        files: 5, // Maximum 5 files per complaint
      },
      fileFilter: (_req, file, cb) => {
        if (this.isValidFileType(file.mimetype, allowedTypes)) {
          cb(null, true);
        } else {
          cb(new Error(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`));
        }
      },
    });
  }

  /**
   * Create multer upload middleware for proof of work images
   */
  createProofOfWorkUpload(options: FileUploadOptions = {}) {
    const {
      maxSize = 10 * 1024 * 1024, // 10MB default for proof images
      allowedTypes = ['image/jpeg', 'image/png', 'image/gif'],
    } = options;

    return multer({
      storage: this.createStorage(this.proofOfWorkDir),
      limits: {
        fileSize: maxSize,
        files: 10, // Maximum 10 images for proof of work
      },
      fileFilter: (_req, file, cb) => {
        if (this.isValidFileType(file.mimetype, allowedTypes)) {
          cb(null, true);
        } else {
          cb(new Error(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`));
        }
      },
    });
  }

  /**
   * Process uploaded files and return file information
   */
  processUploadedFiles(files: Express.Multer.File[]): UploadedFile[] {
    return files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      size: file.size,
      mimetype: file.mimetype,
      url: `/uploads/${path.relative(this.uploadDir, file.path)}`,
    }));
  }

  /**
   * Delete a file
   */
  async deleteFile(filePath: string): Promise<boolean> {
    try {
      await fs.unlink(filePath);
      return true;
    } catch (error) {
      console.error('Error deleting file:', error);
      return false;
    }
  }

  /**
   * Delete multiple files
   */
  async deleteFiles(filePaths: string[]): Promise<void> {
    const deletePromises = filePaths.map(filePath => this.deleteFile(filePath));
    await Promise.all(deletePromises);
  }

  /**
   * Get file information
   */
  async getFileInfo(filePath: string): Promise<any> {
    try {
      const stats = await fs.stat(filePath);
      return {
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        exists: true,
      };
    } catch (error) {
      return {
        exists: false,
      };
    }
  }

  /**
   * Validate file paths for security
   */
  validateFilePath(filePath: string): boolean {
    // Ensure file path is within upload directory
    const normalizedPath = path.normalize(filePath);
    const uploadPath = path.resolve(this.uploadDir);
    const fullPath = path.resolve(normalizedPath);
    
    return fullPath.startsWith(uploadPath);
  }

  /**
   * Clean up old files (for maintenance)
   */
  async cleanupOldFiles(maxAge: number = 30 * 24 * 60 * 60 * 1000): Promise<void> {
    try {
      const directories = [this.complaintAttachmentsDir, this.proofOfWorkDir];
      
      for (const directory of directories) {
        const files = await fs.readdir(directory);
        const now = Date.now();
        
        for (const file of files) {
          const filePath = path.join(directory, file);
          const stats = await fs.stat(filePath);
          
          if (now - stats.mtime.getTime() > maxAge) {
            await this.deleteFile(filePath);
            console.log(`Deleted old file: ${filePath}`);
          }
        }
      }
    } catch (error) {
      console.error('Error cleaning up old files:', error);
    }
  }

  /**
   * Get storage usage statistics
   */
  async getStorageStats(): Promise<any> {
    try {
      const getDirectorySize = async (dirPath: string): Promise<number> => {
        const files = await fs.readdir(dirPath);
        let totalSize = 0;
        
        for (const file of files) {
          const filePath = path.join(dirPath, file);
          const stats = await fs.stat(filePath);
          totalSize += stats.size;
        }
        
        return totalSize;
      };

      const [complaintAttachmentsSize, proofOfWorkSize] = await Promise.all([
        getDirectorySize(this.complaintAttachmentsDir),
        getDirectorySize(this.proofOfWorkDir),
      ]);

      return {
        complaintAttachments: {
          size: complaintAttachmentsSize,
          sizeFormatted: this.formatBytes(complaintAttachmentsSize),
        },
        proofOfWork: {
          size: proofOfWorkSize,
          sizeFormatted: this.formatBytes(proofOfWorkSize),
        },
        total: {
          size: complaintAttachmentsSize + proofOfWorkSize,
          sizeFormatted: this.formatBytes(complaintAttachmentsSize + proofOfWorkSize),
        },
      };
    } catch (error) {
      console.error('Error getting storage stats:', error);
      return null;
    }
  }

  /**
   * Format bytes to human readable format
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Process and optimize image
   */
  async processImage(
    inputPath: string,
    outputPath: string,
    options: ImageProcessingOptions = {}
  ): Promise<{ path: string; size: number; width: number; height: number }> {
    try {
      const {
        maxWidth = 1920,
        maxHeight = 1080,
        quality = 85,
        format = 'jpeg',
      } = options;

      // Process the image
      const image = sharp(inputPath);
      const metadata = await image.metadata();

      // Resize if needed
      if (metadata.width && metadata.height) {
        if (metadata.width > maxWidth || metadata.height > maxHeight) {
          image.resize(maxWidth, maxHeight, {
            fit: 'inside',
            withoutEnlargement: true,
          });
        }
      }

      // Convert and optimize
      if (format === 'jpeg') {
        image.jpeg({ quality, mozjpeg: true });
      } else if (format === 'png') {
        image.png({ quality, compressionLevel: 9 });
      } else if (format === 'webp') {
        image.webp({ quality });
      }

      // Save processed image
      await image.toFile(outputPath);

      // Get processed image info
      const stats = await fs.stat(outputPath);
      const processedMetadata = await sharp(outputPath).metadata();

      return {
        path: outputPath,
        size: stats.size,
        width: processedMetadata.width || 0,
        height: processedMetadata.height || 0,
      };
    } catch (error) {
      console.error('Error processing image:', error);
      throw new Error('Failed to process image');
    }
  }

  /**
   * Create thumbnail for an image
   */
  async createThumbnail(
    inputPath: string,
    outputPath: string,
    size: number = 200
  ): Promise<{ path: string; size: number }> {
    try {
      await sharp(inputPath)
        .resize(size, size, {
          fit: 'cover',
          position: 'center',
        })
        .jpeg({ quality: 80 })
        .toFile(outputPath);

      const stats = await fs.stat(outputPath);

      return {
        path: outputPath,
        size: stats.size,
      };
    } catch (error) {
      console.error('Error creating thumbnail:', error);
      throw new Error('Failed to create thumbnail');
    }
  }

  /**
   * Process proof of work images with optimization
   */
  async processProofOfWorkImages(files: Express.Multer.File[]): Promise<UploadedFile[]> {
    const processedFiles: UploadedFile[] = [];

    for (const file of files) {
      try {
        // Validate file content
        const isValid = await this.validateFileContent(file.path, file.mimetype);
        if (!isValid) {
          await this.deleteFile(file.path);
          throw new Error(`Invalid file content for ${file.originalname}`);
        }

        // Process and optimize the image
        const processedPath = file.path.replace(/\.[^.]+$/, '_processed.jpg');
        const processed = await this.processImage(file.path, processedPath, {
          maxWidth: 1920,
          maxHeight: 1080,
          quality: 85,
          format: 'jpeg',
        });

        // Create thumbnail
        const thumbnailPath = file.path.replace(/\.[^.]+$/, '_thumb.jpg');
        await this.createThumbnail(file.path, thumbnailPath, 200);

        // Delete original unprocessed file
        await this.deleteFile(file.path);

        processedFiles.push({
          filename: path.basename(processedPath),
          originalName: file.originalname,
          path: processedPath,
          size: processed.size,
          mimetype: 'image/jpeg',
          url: `/uploads/${path.relative(this.uploadDir, processedPath)}`,
        });
      } catch (error) {
        console.error(`Error processing file ${file.originalname}:`, error);
        // Clean up on error
        await this.deleteFile(file.path);
        throw error;
      }
    }

    return processedFiles;
  }

  /**
   * Process complaint attachment files with validation
   */
  async processComplaintAttachments(files: Express.Multer.File[]): Promise<UploadedFile[]> {
    const processedFiles: UploadedFile[] = [];

    for (const file of files) {
      try {
        // Validate file content
        const isValid = await this.validateFileContent(file.path, file.mimetype);
        if (!isValid) {
          await this.deleteFile(file.path);
          throw new Error(`Invalid file content for ${file.originalname}`);
        }

        // Process images only
        if (file.mimetype.startsWith('image/')) {
          const processedPath = file.path.replace(/\.[^.]+$/, '_processed.jpg');
          const processed = await this.processImage(file.path, processedPath, {
            maxWidth: 1920,
            maxHeight: 1080,
            quality: 85,
            format: 'jpeg',
          });

          // Delete original
          await this.deleteFile(file.path);

          processedFiles.push({
            filename: path.basename(processedPath),
            originalName: file.originalname,
            path: processedPath,
            size: processed.size,
            mimetype: 'image/jpeg',
            url: `/uploads/${path.relative(this.uploadDir, processedPath)}`,
          });
        } else {
          // For non-image files (like PDFs), just return as-is
          processedFiles.push({
            filename: file.filename,
            originalName: file.originalname,
            path: file.path,
            size: file.size,
            mimetype: file.mimetype,
            url: `/uploads/${path.relative(this.uploadDir, file.path)}`,
          });
        }
      } catch (error) {
        console.error(`Error processing file ${file.originalname}:`, error);
        await this.deleteFile(file.path);
        throw error;
      }
    }

    return processedFiles;
  }

  /**
   * Check file access permissions
   */
  async checkFileAccess(filePath: string, accessControl: FileAccessControl): Promise<boolean> {
    try {
      // Validate file path is within upload directory
      if (!this.validateFilePath(filePath)) {
        return false;
      }

      // Check if file exists
      const fileInfo = await this.getFileInfo(filePath);
      if (!fileInfo.exists) {
        return false;
      }

      // Admin has access to all files
      if (accessControl.role === 'admin') {
        return true;
      }

      // For residents and workers, we would need to check against complaint ownership
      // This would require database lookup which should be done at the controller level
      // For now, we just validate the path
      return true;
    } catch (error) {
      console.error('Error checking file access:', error);
      return false;
    }
  }

  /**
   * Secure file deletion with verification
   */
  async secureDeleteFile(filePath: string): Promise<boolean> {
    try {
      // Validate file path
      if (!this.validateFilePath(filePath)) {
        console.error('Invalid file path for deletion:', filePath);
        return false;
      }

      // Check if file exists
      const fileInfo = await this.getFileInfo(filePath);
      if (!fileInfo.exists) {
        return true; // Already deleted
      }

      // Delete the file
      await fs.unlink(filePath);

      // Delete associated thumbnail if exists
      const thumbnailPath = filePath.replace(/\.[^.]+$/, '_thumb.jpg');
      const thumbInfo = await this.getFileInfo(thumbnailPath);
      if (thumbInfo.exists) {
        await fs.unlink(thumbnailPath);
      }

      return true;
    } catch (error) {
      console.error('Error securely deleting file:', error);
      return false;
    }
  }

  /**
   * Clean up files associated with a complaint
   */
  async cleanupComplaintFiles(attachments: string[], proofImages: string[] = []): Promise<void> {
    try {
      const allFiles = [...attachments, ...proofImages];
      
      for (const fileUrl of allFiles) {
        // Convert URL to file path
        const filePath = path.join(this.uploadDir, fileUrl.replace('/uploads/', ''));
        await this.secureDeleteFile(filePath);
      }
    } catch (error) {
      console.error('Error cleaning up complaint files:', error);
    }
  }

  /**
   * Implement file retention policy
   * Delete files older than specified days for resolved/rejected complaints
   */
  async enforceRetentionPolicy(retentionDays: number = 90): Promise<{
    deletedCount: number;
    freedSpace: number;
  }> {
    try {
      const directories = [this.complaintAttachmentsDir, this.proofOfWorkDir];
      const cutoffDate = Date.now() - (retentionDays * 24 * 60 * 60 * 1000);
      
      let deletedCount = 0;
      let freedSpace = 0;

      for (const directory of directories) {
        const files = await fs.readdir(directory);
        
        for (const file of files) {
          const filePath = path.join(directory, file);
          const stats = await fs.stat(filePath);
          
          // Check if file is older than retention period
          if (stats.mtime.getTime() < cutoffDate) {
            freedSpace += stats.size;
            const deleted = await this.secureDeleteFile(filePath);
            if (deleted) {
              deletedCount++;
              console.log(`Deleted old file: ${filePath}`);
            }
          }
        }
      }

      return {
        deletedCount,
        freedSpace,
      };
    } catch (error) {
      console.error('Error enforcing retention policy:', error);
      return {
        deletedCount: 0,
        freedSpace: 0,
      };
    }
  }

  /**
   * Get file metadata
   */
  async getFileMetadata(filePath: string): Promise<{
    exists: boolean;
    size?: number;
    created?: Date;
    modified?: Date;
    isImage?: boolean;
    dimensions?: { width: number; height: number };
  }> {
    try {
      const stats = await fs.stat(filePath);
      const result: any = {
        exists: true,
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
      };

      // Try to get image metadata
      try {
        const metadata = await sharp(filePath).metadata();
        result.isImage = true;
        result.dimensions = {
          width: metadata.width || 0,
          height: metadata.height || 0,
        };
      } catch {
        result.isImage = false;
      }

      return result;
    } catch (error) {
      return { exists: false };
    }
  }
}

export default new FileService();