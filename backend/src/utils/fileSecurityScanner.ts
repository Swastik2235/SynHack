import fs from 'fs';
import path from 'path';
import { AppError } from './errors.js';

/**
 * File type signatures (magic numbers)
 */
const FILE_SIGNATURES: Record<string, string[]> = {
  'image/jpeg': ['FFD8FF'],
  'image/png': ['89504E47'],
  'image/gif': ['474946'],
  'image/webp': ['52494646'],
  'application/pdf': ['25504446'],
  'audio/mpeg': ['494433', 'FFFB'],
  'audio/wav': ['52494646'],
  'audio/ogg': ['4F676753'],
  'video/mp4': ['66747970'],
};

/**
 * Dangerous file extensions
 */
const DANGEROUS_EXTENSIONS = [
  '.exe', '.bat', '.cmd', '.com', '.pif', '.scr', '.vbs', '.js', '.jar',
  '.msi', '.app', '.deb', '.rpm', '.dmg', '.pkg', '.sh', '.ps1', '.psm1',
  '.dll', '.so', '.dylib', '.sys', '.drv',
];

/**
 * Suspicious patterns in file content
 */
const SUSPICIOUS_PATTERNS = [
  /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
  /javascript:/gi,
  /on\w+\s*=\s*["'][^"']*["']/gi,
  /<iframe[\s\S]*?>/gi,
  /<embed[\s\S]*?>/gi,
  /<object[\s\S]*?>/gi,
];

/**
 * Read file signature (magic number)
 */
const readFileSignature = (filePath: string, bytes: number = 8): string => {
  try {
    const buffer = Buffer.alloc(bytes);
    const fd = fs.openSync(filePath, 'r');
    fs.readSync(fd, buffer, 0, bytes, 0);
    fs.closeSync(fd);
    
    return buffer.toString('hex').toUpperCase();
  } catch (error) {
    console.error('Error reading file signature:', error);
    return '';
  }
};

/**
 * Verify file type matches its content
 */
export const verifyFileType = (filePath: string, declaredMimeType: string): boolean => {
  const signature = readFileSignature(filePath);
  
  if (!signature) {
    return false;
  }
  
  const expectedSignatures = FILE_SIGNATURES[declaredMimeType];
  
  if (!expectedSignatures) {
    // Unknown MIME type, allow but log warning
    console.warn(`Unknown MIME type: ${declaredMimeType}`);
    return true;
  }
  
  return expectedSignatures.some(sig => signature.startsWith(sig));
};

/**
 * Check for dangerous file extensions
 */
export const checkDangerousExtension = (filename: string): boolean => {
  const ext = path.extname(filename).toLowerCase();
  return DANGEROUS_EXTENSIONS.includes(ext);
};

/**
 * Scan file content for suspicious patterns
 */
export const scanFileContent = async (filePath: string): Promise<boolean> => {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    
    for (const pattern of SUSPICIOUS_PATTERNS) {
      if (pattern.test(content)) {
        console.warn(`Suspicious pattern found in file: ${filePath}`);
        return false;
      }
    }
    
    return true;
  } catch (error) {
    // If file is binary or can't be read as text, skip content scanning
    return true;
  }
};

/**
 * Check file size
 */
export const checkFileSize = (filePath: string, maxSize: number): boolean => {
  try {
    const stats = fs.statSync(filePath);
    return stats.size <= maxSize;
  } catch (error) {
    console.error('Error checking file size:', error);
    return false;
  }
};

/**
 * Comprehensive file security scan
 */
export const scanFile = async (file: Express.Multer.File): Promise<void> => {
  // Check dangerous extension
  if (checkDangerousExtension(file.originalname)) {
    throw new AppError('File type not allowed', 400);
  }
  
  // Verify file type matches content
  if (!verifyFileType(file.path, file.mimetype)) {
    throw new AppError('File type mismatch - file content does not match declared type', 400);
  }
  
  // Check file size (10MB max)
  const maxSize = 10 * 1024 * 1024; // 10MB
  if (!checkFileSize(file.path, maxSize)) {
    throw new AppError('File size exceeds maximum allowed size', 400);
  }
  
  // Scan file content for suspicious patterns (for text-based files)
  const textMimeTypes = ['text/', 'application/json', 'application/xml'];
  if (textMimeTypes.some(type => file.mimetype.startsWith(type))) {
    const isClean = await scanFileContent(file.path);
    if (!isClean) {
      throw new AppError('Suspicious content detected in file', 400);
    }
  }
};

/**
 * Generate safe filename
 */
export const generateSafeFilename = (originalFilename: string): string => {
  // Remove any path traversal attempts
  const basename = path.basename(originalFilename);
  
  // Remove special characters except dots, hyphens, and underscores
  const safeName = basename.replace(/[^a-zA-Z0-9._-]/g, '_');
  
  // Add timestamp to prevent collisions
  const timestamp = Date.now();
  const ext = path.extname(safeName);
  const nameWithoutExt = path.basename(safeName, ext);
  
  return `${nameWithoutExt}_${timestamp}${ext}`;
};

/**
 * Validate file path to prevent directory traversal
 */
export const validateFilePath = (filePath: string, baseDir: string): boolean => {
  const resolvedPath = path.resolve(filePath);
  const resolvedBaseDir = path.resolve(baseDir);
  
  return resolvedPath.startsWith(resolvedBaseDir);
};

/**
 * Clean up uploaded file
 */
export const cleanupFile = (filePath: string): void => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    console.error('Error cleaning up file:', error);
  }
};

/**
 * Quarantine suspicious file
 */
export const quarantineFile = (filePath: string): void => {
  try {
    const quarantineDir = path.join(process.cwd(), 'quarantine');
    
    if (!fs.existsSync(quarantineDir)) {
      fs.mkdirSync(quarantineDir, { recursive: true });
    }
    
    const filename = path.basename(filePath);
    const quarantinePath = path.join(quarantineDir, `${Date.now()}_${filename}`);
    
    fs.renameSync(filePath, quarantinePath);
    
    console.warn(`File quarantined: ${quarantinePath}`);
  } catch (error) {
    console.error('Error quarantining file:', error);
    // If quarantine fails, delete the file
    cleanupFile(filePath);
  }
};

/**
 * Allowed MIME types for different file categories
 */
export const ALLOWED_MIME_TYPES = {
  images: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  audio: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm'],
  documents: ['application/pdf', 'text/plain'],
};

/**
 * Validate file against allowed types
 */
export const validateFileType = (file: Express.Multer.File, category: keyof typeof ALLOWED_MIME_TYPES): boolean => {
  const allowedTypes = ALLOWED_MIME_TYPES[category];
  return allowedTypes.includes(file.mimetype);
};
