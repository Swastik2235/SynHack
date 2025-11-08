/**
 * User-friendly error messages for common error scenarios
 */

export const ErrorMessages = {
  // Authentication errors
  INVALID_CREDENTIALS: 'The email or password you entered is incorrect. Please try again.',
  ACCOUNT_LOCKED: 'Your account has been temporarily locked due to multiple failed login attempts. Please try again in 15 minutes.',
  ACCOUNT_DISABLED: 'Your account has been disabled. Please contact the administrator.',
  SESSION_EXPIRED: 'Your session has expired. Please log in again.',
  UNAUTHORIZED: 'You do not have permission to access this resource.',
  
  // Validation errors
  REQUIRED_FIELD: (field: string) => `${field} is required.`,
  INVALID_FORMAT: (field: string) => `${field} has an invalid format.`,
  INVALID_EMAIL: 'Please enter a valid email address.',
  INVALID_PHONE: 'Please enter a valid phone number.',
  PASSWORD_TOO_SHORT: 'Password must be at least 8 characters long.',
  PASSWORD_MISMATCH: 'Passwords do not match.',
  
  // Complaint errors
  COMPLAINT_NOT_FOUND: 'The complaint you are looking for does not exist or has been deleted.',
  COMPLAINT_ALREADY_ASSIGNED: 'This complaint has already been assigned to a worker.',
  COMPLAINT_CANNOT_UPDATE: 'You cannot update this complaint in its current status.',
  COMPLAINT_CANNOT_DELETE: 'You cannot delete this complaint.',
  
  // File upload errors
  FILE_TOO_LARGE: (maxSize: string) => `The file is too large. Maximum size is ${maxSize}.`,
  INVALID_FILE_TYPE: (allowedTypes: string) => `Invalid file type. Allowed types: ${allowedTypes}.`,
  FILE_UPLOAD_FAILED: 'File upload failed. Please try again.',
  
  // User errors
  USER_NOT_FOUND: 'User not found.',
  USER_ALREADY_EXISTS: 'A user with this email already exists.',
  INVALID_USER_ROLE: 'Invalid user role specified.',
  
  // Worker errors
  WORKER_NOT_AVAILABLE: 'The selected worker is not available.',
  WORKER_NOT_FOUND: 'Worker not found.',
  
  // Proof of work errors
  PROOF_ALREADY_SUBMITTED: 'Proof of work has already been submitted for this complaint.',
  PROOF_NOT_FOUND: 'Proof of work not found.',
  PROOF_CANNOT_APPROVE: 'You cannot approve this proof of work.',
  
  // Notification errors
  NOTIFICATION_NOT_FOUND: 'Notification not found.',
  NOTIFICATION_SEND_FAILED: 'Failed to send notification. Please try again.',
  
  // External service errors
  EMAIL_SERVICE_UNAVAILABLE: 'Email service is temporarily unavailable. We will retry sending your notification.',
  SMS_SERVICE_UNAVAILABLE: 'SMS service is temporarily unavailable. We will retry sending your notification.',
  VOICE_SERVICE_UNAVAILABLE: 'Voice processing service is temporarily unavailable. Please try again later.',
  
  // Database errors
  DATABASE_ERROR: 'A database error occurred. Please try again later.',
  DATABASE_CONNECTION_ERROR: 'Unable to connect to the database. Please try again later.',
  
  // Rate limiting
  RATE_LIMIT_EXCEEDED: 'Too many requests. Please slow down and try again later.',
  AUTH_RATE_LIMIT_EXCEEDED: 'Too many login attempts. Please try again in 15 minutes.',
  
  // General errors
  INTERNAL_SERVER_ERROR: 'An unexpected error occurred. Please try again later.',
  SERVICE_UNAVAILABLE: 'The service is temporarily unavailable. Please try again later.',
  BAD_REQUEST: 'The request could not be processed. Please check your input.',
  NOT_FOUND: 'The requested resource was not found.',
  CONFLICT: 'The request conflicts with existing data.',
  
  // Emergency errors
  EMERGENCY_DETECTION_FAILED: 'Failed to process emergency detection. The complaint has been created but may not be prioritized.',
  EMERGENCY_ALERT_FAILED: 'Failed to send emergency alert. Please contact administrators directly.',
};

/**
 * Get user-friendly error message based on error code
 */
export function getUserFriendlyMessage(errorCode: string, details?: any): string {
  switch (errorCode) {
    case 'AUTHENTICATION_ERROR':
      return ErrorMessages.INVALID_CREDENTIALS;
    case 'AUTHORIZATION_ERROR':
      return ErrorMessages.UNAUTHORIZED;
    case 'TOKEN_EXPIRED':
      return ErrorMessages.SESSION_EXPIRED;
    case 'ACCOUNT_LOCKED':
      return ErrorMessages.ACCOUNT_LOCKED;
    case 'NOT_FOUND':
      return details?.resource 
        ? `${details.resource} not found.`
        : ErrorMessages.NOT_FOUND;
    case 'VALIDATION_ERROR':
      return details?.field
        ? ErrorMessages.REQUIRED_FIELD(details.field)
        : ErrorMessages.BAD_REQUEST;
    case 'FILE_UPLOAD_ERROR':
      return ErrorMessages.FILE_UPLOAD_FAILED;
    case 'RATE_LIMIT_ERROR':
      return ErrorMessages.RATE_LIMIT_EXCEEDED;
    case 'EXTERNAL_SERVICE_ERROR':
      if (details?.service === 'Email') {
        return ErrorMessages.EMAIL_SERVICE_UNAVAILABLE;
      } else if (details?.service === 'SMS') {
        return ErrorMessages.SMS_SERVICE_UNAVAILABLE;
      }
      return ErrorMessages.SERVICE_UNAVAILABLE;
    case 'DATABASE_ERROR':
      return ErrorMessages.DATABASE_ERROR;
    case 'DATABASE_CONNECTION_ERROR':
      return ErrorMessages.DATABASE_CONNECTION_ERROR;
    default:
      return ErrorMessages.INTERNAL_SERVER_ERROR;
  }
}

/**
 * Sanitize error details for production
 */
export function sanitizeErrorDetails(details: any, isProduction: boolean): any {
  if (!isProduction) {
    return details;
  }

  // In production, only return safe details
  if (!details) {
    return undefined;
  }

  const safeDetails: any = {};

  // Only include specific safe fields
  const safeFields = ['field', 'fields', 'resource', 'service', 'code'];
  
  for (const field of safeFields) {
    if (details[field] !== undefined) {
      safeDetails[field] = details[field];
    }
  }

  return Object.keys(safeDetails).length > 0 ? safeDetails : undefined;
}
