import { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateUser, refreshAccessToken, logoutUser } from '../services/authService.js';

/**
 * Validation rules for login
 */
export const loginValidation = [
  body('studentId')
    .notEmpty()
    .withMessage('Student ID is required')
    .isLength({ min: 1, max: 20 })
    .withMessage('Student ID must be between 1 and 20 characters')
    .trim(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
];

/**
 * Validation rules for refresh token
 */
export const refreshTokenValidation = [
  body('refreshToken')
    .notEmpty()
    .withMessage('Refresh token is required')
    .isJWT()
    .withMessage('Invalid refresh token format'),
];

/**
 * Login endpoint
 */
export const login = async (req: Request, res: Response): Promise<void> => {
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

    const { studentId, password } = req.body;

    // Authenticate user
    const result = await authenticateUser({ studentId, password });

    if (!result.success) {
      const statusCode = result.error?.code === 'ACCOUNT_LOCKED' ? 423 : 401;
      res.status(statusCode).json({
        success: false,
        error: {
          ...result.error,
          requestId: req.headers['x-request-id'] || 'unknown',
        },
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result.data,
      message: 'Login successful',
    });
  } catch (error) {
    console.error('Login controller error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred during login',
        timestamp: new Date(),
        requestId: req.headers['x-request-id'] || 'unknown',
      },
    });
  }
};

/**
 * Refresh token endpoint
 */
export const refreshToken = async (req: Request, res: Response): Promise<void> => {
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

    const { refreshToken: token } = req.body;

    // Refresh access token
    const result = await refreshAccessToken(token);

    if (!result.success) {
      res.status(401).json({
        success: false,
        error: {
          ...result.error,
          requestId: req.headers['x-request-id'] || 'unknown',
        },
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result.data,
      message: 'Token refreshed successfully',
    });
  } catch (error) {
    console.error('Refresh token controller error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred during token refresh',
        timestamp: new Date(),
        requestId: req.headers['x-request-id'] || 'unknown',
      },
    });
  }
};

/**
 * Logout endpoint
 */
export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_REQUIRED',
          message: 'Authentication is required',
          timestamp: new Date(),
          requestId: req.headers['x-request-id'] || 'unknown',
        },
      });
      return;
    }

    // Get access token from header
    const authHeader = req.headers.authorization;
    const accessToken = authHeader && authHeader.split(' ')[1];

    if (!accessToken) {
      res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_TOKEN',
          message: 'Access token is required for logout',
          timestamp: new Date(),
          requestId: req.headers['x-request-id'] || 'unknown',
        },
      });
      return;
    }

    // Logout user
    await logoutUser(req.user.userId, accessToken);

    res.status(200).json({
      success: true,
      message: 'Logout successful',
    });
  } catch (error) {
    console.error('Logout controller error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred during logout',
        timestamp: new Date(),
        requestId: req.headers['x-request-id'] || 'unknown',
      },
    });
  }
};

/**
 * Verify token endpoint (for checking if token is valid)
 */
export const verifyToken = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid or expired token',
          timestamp: new Date(),
          requestId: req.headers['x-request-id'] || 'unknown',
        },
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          userId: req.user.userId,
          studentId: req.user.studentId,
          role: req.user.role,
          email: req.user.email,
        },
      },
      message: 'Token is valid',
    });
  } catch (error) {
    console.error('Verify token controller error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred during token verification',
        timestamp: new Date(),
        requestId: req.headers['x-request-id'] || 'unknown',
      },
    });
  }
};