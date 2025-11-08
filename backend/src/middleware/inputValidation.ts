import { Request, Response, NextFunction } from 'express';
import validator from 'validator';
import { AppError } from '../utils/errors.js';

/**
 * Sanitize string input to prevent XSS attacks
 */
export const sanitizeString = (input: string): string => {
  if (!input) return input;
  
  // Remove any HTML tags
  let sanitized = validator.escape(input);
  
  // Remove any script tags and their content
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // Remove any event handlers
  sanitized = sanitized.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');
  
  return sanitized.trim();
};

/**
 * Sanitize object recursively
 */
export const sanitizeObject = (obj: any): any => {
  if (typeof obj === 'string') {
    return sanitizeString(obj);
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }
  
  if (obj !== null && typeof obj === 'object') {
    const sanitized: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        sanitized[key] = sanitizeObject(obj[key]);
      }
    }
    return sanitized;
  }
  
  return obj;
};

/**
 * Middleware to sanitize request body
 */
export const sanitizeBody = (req: Request, res: Response, next: NextFunction): void => {
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  next();
};

/**
 * Middleware to sanitize query parameters
 */
export const sanitizeQuery = (req: Request, res: Response, next: NextFunction): void => {
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }
  next();
};

/**
 * Validate email format
 */
export const validateEmail = (email: string): boolean => {
  return validator.isEmail(email);
};

/**
 * Validate phone number format
 */
export const validatePhone = (phone: string): boolean => {
  // Indian phone number format: +91XXXXXXXXXX or 10 digits
  const phoneRegex = /^(\+91)?[6-9]\d{9}$/;
  return phoneRegex.test(phone.replace(/[\s\-()]/g, ''));
};

/**
 * Validate UUID format
 */
export const validateUUID = (uuid: string): boolean => {
  return validator.isUUID(uuid);
};

/**
 * Validate student ID format (VNIT specific)
 */
export const validateStudentId = (studentId: string): boolean => {
  // Format: YYYYBCSXXX or similar (year + branch + number)
  const studentIdRegex = /^[0-9]{4}[A-Z]{3}[0-9]{3}$/;
  return studentIdRegex.test(studentId);
};

/**
 * Validate file upload
 */
export const validateFileUpload = (file: Express.Multer.File, allowedTypes: string[], maxSize: number): void => {
  if (!file) {
    throw new AppError('No file uploaded', 400);
  }
  
  // Check file type
  if (!allowedTypes.includes(file.mimetype)) {
    throw new AppError(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`, 400);
  }
  
  // Check file size
  if (file.size > maxSize) {
    throw new AppError(`File size exceeds maximum allowed size of ${maxSize / (1024 * 1024)}MB`, 400);
  }
  
  // Check for suspicious file extensions
  const suspiciousExtensions = ['.exe', '.bat', '.cmd', '.sh', '.ps1', '.vbs', '.js', '.jar'];
  const fileExtension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
  
  if (suspiciousExtensions.includes(fileExtension)) {
    throw new AppError('Suspicious file extension detected', 400);
  }
};

/**
 * Validate complaint data
 */
export const validateComplaintData = (data: any): void => {
  if (!data.title || typeof data.title !== 'string' || data.title.length < 5 || data.title.length > 200) {
    throw new AppError('Title must be between 5 and 200 characters', 400);
  }
  
  if (!data.description || typeof data.description !== 'string' || data.description.length < 10 || data.description.length > 2000) {
    throw new AppError('Description must be between 10 and 2000 characters', 400);
  }
  
  const validCategories = ['electrical', 'plumbing', 'maintenance', 'cleaning', 'emergency'];
  if (!data.category || !validCategories.includes(data.category)) {
    throw new AppError(`Category must be one of: ${validCategories.join(', ')}`, 400);
  }
  
  const validPriorities = ['low', 'medium', 'high', 'critical'];
  if (data.priority && !validPriorities.includes(data.priority)) {
    throw new AppError(`Priority must be one of: ${validPriorities.join(', ')}`, 400);
  }
  
  if (!data.location || typeof data.location !== 'object') {
    throw new AppError('Location is required', 400);
  }
  
  if (!data.location.block || typeof data.location.block !== 'string') {
    throw new AppError('Location block is required', 400);
  }
  
  if (!data.location.floor || typeof data.location.floor !== 'number' || data.location.floor < 0) {
    throw new AppError('Valid location floor is required', 400);
  }
};

/**
 * Validate user registration data
 */
export const validateUserRegistration = (data: any): void => {
  if (!data.studentId || !validateStudentId(data.studentId)) {
    throw new AppError('Valid student ID is required (format: YYYYBCSXXX)', 400);
  }
  
  if (!data.name || typeof data.name !== 'string' || data.name.length < 2 || data.name.length > 100) {
    throw new AppError('Name must be between 2 and 100 characters', 400);
  }
  
  if (!data.email || !validateEmail(data.email)) {
    throw new AppError('Valid email address is required', 400);
  }
  
  if (!data.phone || !validatePhone(data.phone)) {
    throw new AppError('Valid phone number is required', 400);
  }
  
  if (!data.hostelBlock || typeof data.hostelBlock !== 'string' || data.hostelBlock.length === 0) {
    throw new AppError('Hostel block is required', 400);
  }
  
  if (!data.roomNumber || typeof data.roomNumber !== 'string' || data.roomNumber.length === 0) {
    throw new AppError('Room number is required', 400);
  }
  
  if (!data.password || typeof data.password !== 'string' || data.password.length < 8) {
    throw new AppError('Password must be at least 8 characters long', 400);
  }
  
  // Password strength validation
  const hasUpperCase = /[A-Z]/.test(data.password);
  const hasLowerCase = /[a-z]/.test(data.password);
  const hasNumbers = /\d/.test(data.password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(data.password);
  
  if (!hasUpperCase || !hasLowerCase || !hasNumbers || !hasSpecialChar) {
    throw new AppError('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character', 400);
  }
};

/**
 * Prevent SQL injection by validating query parameters
 */
export const preventSQLInjection = (req: Request, res: Response, next: NextFunction): void => {
  const checkForSQLInjection = (value: any): boolean => {
    if (typeof value !== 'string') return false;
    
    const sqlPatterns = [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE|UNION|DECLARE)\b)/gi,
      /(--|;|\/\*|\*\/|xp_|sp_)/gi,
      /('|(\\')|(;)|(--)|(\/\*))/gi,
    ];
    
    return sqlPatterns.some(pattern => pattern.test(value));
  };
  
  const validateObject = (obj: any): void => {
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        const value = obj[key];
        
        if (typeof value === 'string' && checkForSQLInjection(value)) {
          throw new AppError('Potential SQL injection detected', 400);
        }
        
        if (typeof value === 'object' && value !== null) {
          validateObject(value);
        }
      }
    }
  };
  
  try {
    if (req.body) validateObject(req.body);
    if (req.query) validateObject(req.query);
    if (req.params) validateObject(req.params);
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Rate limiting per user
 */
export const userRateLimit = new Map<string, { count: number; resetTime: number }>();

export const checkUserRateLimit = (userId: string, maxRequests: number = 100, windowMs: number = 60000): boolean => {
  const now = Date.now();
  const userLimit = userRateLimit.get(userId);
  
  if (!userLimit || now > userLimit.resetTime) {
    userRateLimit.set(userId, { count: 1, resetTime: now + windowMs });
    return true;
  }
  
  if (userLimit.count >= maxRequests) {
    return false;
  }
  
  userLimit.count++;
  return true;
};
