// Application constants
export const APP_CONFIG = {
  NAME: 'VNIT Hostel Grievance System',
  VERSION: '1.0.0',
  API_VERSION: 'v1',
} as const;

// File upload constants
export const FILE_UPLOAD = {
  MAX_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif'],
  ALLOWED_DOCUMENT_TYPES: ['application/pdf', 'text/plain'],
} as const;

// Pagination constants
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
} as const;

// Authentication constants
export const AUTH = {
  JWT_EXPIRES_IN: '15m',
  REFRESH_TOKEN_EXPIRES_IN: '7d',
  MAX_LOGIN_ATTEMPTS: 3,
  LOCKOUT_DURATION: 15 * 60 * 1000, // 15 minutes
} as const;

// Notification constants
export const NOTIFICATIONS = {
  DELIVERY_TIMEOUT: 60 * 1000, // 1 minute
  RETRY_ATTEMPTS: 3,
  BATCH_SIZE: 100,
} as const;

// Complaint constants
export const COMPLAINTS = {
  MIN_DESCRIPTION_LENGTH: 10,
  MAX_DESCRIPTION_LENGTH: 1000,
  MAX_ATTACHMENTS: 5,
  EMERGENCY_RESPONSE_TIME: 10 * 1000, // 10 seconds
} as const;

// Rate limiting constants
export const RATE_LIMITS = {
  WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  MAX_REQUESTS: 100,
  EMERGENCY_MAX_REQUESTS: 10,
} as const;

// Database constants
export const DATABASE = {
  CONNECTION_POOL_MIN: 2,
  CONNECTION_POOL_MAX: 10,
  QUERY_TIMEOUT: 30000, // 30 seconds
} as const;