import { Router } from 'express';
import {
  login,
  refreshToken,
  logout,
  verifyToken,
  loginValidation,
  refreshTokenValidation,
} from '../controllers/authController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

/**
 * @route   POST /auth/login
 * @desc    Authenticate user with VNIT credentials
 * @access  Public
 */
router.post('/login', loginValidation, login);

/**
 * @route   POST /auth/refresh
 * @desc    Refresh access token using refresh token
 * @access  Public
 */
router.post('/refresh', refreshTokenValidation, refreshToken);

/**
 * @route   POST /auth/logout
 * @desc    Logout user and invalidate tokens
 * @access  Private
 */
router.post('/logout', authenticateToken, logout);

/**
 * @route   GET /auth/verify
 * @desc    Verify if current token is valid
 * @access  Private
 */
router.get('/verify', authenticateToken, verifyToken);

export default router;