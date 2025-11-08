import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Request } from 'express';
import { generateSafeFilename, scanFile, cleanupFile, quarantineFile } from '../utils/fileSecurityScanner.js';
import { AppError } from '../utils/errors.js';

// Ensure upload directories exist
const ensureUploadDirs = () => {
  const dirs = ['uploads/complaints', 'uploads/proof', 'uploads/voice', 'uploads/temp'];
  
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
};

ensureUploadDirs();

/**
 * Configure multer storage
 */
const storage = multer.diskStorage({
  destination: (req: Request, file: Express.Multer.File, cb) => {
    let uploadPath = 'uploads/temp';
    
    // Determine upload path based on field name
    if (file.fieldname === 'complaint_attachments') {
      uploadPath = 'uploads/complaints';
    } else if (file.fieldname === 'proof_images') {
      uploadPath = 'uploads/proof';
    } else if (file.fieldname === 'voice_recording') {
      uploadPath = 'uploads/voice';
    }
    
    cb(null, uploadPath);
  },
  filename: (req: Request, file: Express.Multer.File, cb) => {
    const safeFilename = generateSafeFilename(file.originalname);
    cb(null, safeFilename);
  },
});

/**
 * File filter for multer
 */
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Allowed MIME types
  const allowedImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const allowedAudioTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm'];
  const allowedDocTypes = ['application/pdf', 'text/plain'];
  
  const allAllowedTypes = [...allowedImageTypes, ...allowedAudioTypes, ...allowedDocTypes];
  
  if (allAllowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError(`File type ${file.mimetype} is not allowed`, 400));
  }
};

/**
 * Multer configuration
 */
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 5, // Maximum 5 files per request
  },
});

/**
 * Secure file upload middleware with scanning
 */
export const secureUpload = (fieldName: string, maxCount: number = 1) => {
  return async (req: Request, res: any, next: any) => {
    const uploadMiddleware = maxCount === 1 
      ? upload.single(fieldName)
      : upload.array(fieldName, maxCount);
    
    uploadMiddleware(req, res, async (err: any) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return next(new AppError('File size exceeds 10MB limit', 400));
          }
          if (err.code === 'LIMIT_FILE_COUNT') {
            return next(new AppError(`Maximum ${maxCount} files allowed`, 400));
          }
          if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return next(new AppError('Unexpected file field', 400));
          }
        }
        return next(err);
      }
      
      try {
        // Scan uploaded files
        const files = req.file ? [req.file] : (req.files as Express.Multer.File[] || []);
        
        for (const file of files) {
          try {
            await scanFile(file);
          } catch (scanError: any) {
            // Quarantine suspicious file
            quarantineFile(file.path);
            
            // Clean up other uploaded files
            files.forEach(f => {
              if (f.path !== file.path) {
                cleanupFile(f.path);
              }
            });
            
            return next(new AppError(scanError.message || 'File security scan failed', 400));
          }
        }
        
        next();
      } catch (error) {
        // Clean up uploaded files on error
        const files = req.file ? [req.file] : (req.files as Express.Multer.File[] || []);
        files.forEach(file => cleanupFile(file.path));
        
        next(error);
      }
    });
  };
};

/**
 * Middleware for complaint attachments
 */
export const uploadComplaintAttachments = secureUpload('complaint_attachments', 5);

/**
 * Middleware for proof of work images
 */
export const uploadProofImages = secureUpload('proof_images', 3);

/**
 * Middleware for voice recordings
 */
export const uploadVoiceRecording = secureUpload('voice_recording', 1);

/**
 * Clean up temporary files older than 24 hours
 */
export const cleanupTempFiles = () => {
  const tempDir = 'uploads/temp';
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  
  if (!fs.existsSync(tempDir)) {
    return;
  }
  
  fs.readdir(tempDir, (err, files) => {
    if (err) {
      console.error('Error reading temp directory:', err);
      return;
    }
    
    files.forEach(file => {
      const filePath = path.join(tempDir, file);
      
      fs.stat(filePath, (err, stats) => {
        if (err) {
          console.error('Error getting file stats:', err);
          return;
        }
        
        const fileAge = Date.now() - stats.mtimeMs;
        
        if (fileAge > maxAge) {
          fs.unlink(filePath, (err) => {
            if (err) {
              console.error('Error deleting temp file:', err);
            } else {
              console.log(`Deleted old temp file: ${file}`);
            }
          });
        }
      });
    });
  });
};

// Schedule temp file cleanup every hour
setInterval(cleanupTempFiles, 60 * 60 * 1000);
