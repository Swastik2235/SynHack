import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import {
  generateTokenPair,
  storeRefreshToken,
  removeRefreshToken,
  verifyRefreshToken,
  getStoredRefreshToken,
  blacklistToken,
  JWTPayload,
  TokenPair,
} from '../utils/jwt.js';

export interface LoginCredentials {
  studentId: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  data?: {
    user: {
      id: string;
      studentId: string;
      name: string;
      email: string;
      role: string;
      hostelBlock: string;
      roomNumber: string;
    };
    tokens: TokenPair;
  };
  error?: {
    code: string;
    message: string;
    timestamp: Date;
  };
}

export interface RefreshTokenResponse {
  success: boolean;
  data?: {
    tokens: TokenPair;
  };
  error?: {
    code: string;
    message: string;
    timestamp: Date;
  };
}

/**
 * Authenticate user with student ID and password
 */
export const authenticateUser = async (credentials: LoginCredentials): Promise<LoginResponse> => {
  try {
    const { studentId, password } = credentials;

    console.log('🔍 Login attempt:', { studentId, passwordLength: password.length });

    // Find user by student ID
    const user = await User.findOne({
      where: { studentId, isActive: true },
    });

    console.log('👤 User found:', user ? `Yes (${user.email})` : 'No');

    if (!user) {
      console.log('❌ User not found in database');
      return {
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid student ID or password',
          timestamp: new Date(),
        },
      };
    }

    // Check if account is locked
    if (user.isAccountLocked()) {
      return {
        success: false,
        error: {
          code: 'ACCOUNT_LOCKED',
          message: 'Account is temporarily locked due to multiple failed login attempts',
          timestamp: new Date(),
        },
      };
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      // Increment failed login attempts
      user.incrementFailedLogins();
      await user.save();

      return {
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid student ID or password',
          timestamp: new Date(),
        },
      };
    }

    // Reset failed login attempts on successful login
    user.resetFailedLogins();
    user.lastLoginAt = new Date();
    await user.save();

    // Generate JWT tokens
    const jwtPayload: JWTPayload = {
      userId: user.id,
      studentId: user.studentId,
      role: user.role,
      email: user.email,
    };

    const tokens = generateTokenPair(jwtPayload);

    // Store refresh token in Redis
    await storeRefreshToken(user.id, tokens.refreshToken);

    return {
      success: true,
      data: {
        user: {
          id: user.id,
          studentId: user.studentId,
          name: user.name,
          email: user.email,
          role: user.role,
          hostelBlock: user.hostelBlock,
          roomNumber: user.roomNumber,
        },
        tokens,
      },
    };
  } catch (error) {
    console.error('Authentication error:', error);
    return {
      success: false,
      error: {
        code: 'AUTHENTICATION_FAILED',
        message: 'Authentication failed due to server error',
        timestamp: new Date(),
      },
    };
  }
};

/**
 * Refresh access token using refresh token
 */
export const refreshAccessToken = async (refreshToken: string): Promise<RefreshTokenResponse> => {
  try {
    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

    // Check if refresh token exists in Redis
    const storedToken = await getStoredRefreshToken(decoded.userId);
    if (!storedToken || storedToken !== refreshToken) {
      return {
        success: false,
        error: {
          code: 'INVALID_REFRESH_TOKEN',
          message: 'Invalid or expired refresh token',
          timestamp: new Date(),
        },
      };
    }

    // Verify user still exists and is active
    const user = await User.findOne({
      where: { id: decoded.userId, isActive: true },
    });

    if (!user) {
      // Remove invalid refresh token
      await removeRefreshToken(decoded.userId);
      return {
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found or inactive',
          timestamp: new Date(),
        },
      };
    }

    // Generate new token pair
    const jwtPayload: JWTPayload = {
      userId: user.id,
      studentId: user.studentId,
      role: user.role,
      email: user.email,
    };

    const tokens = generateTokenPair(jwtPayload);

    // Store new refresh token
    await storeRefreshToken(user.id, tokens.refreshToken);

    return {
      success: true,
      data: {
        tokens,
      },
    };
  } catch (error) {
    console.error('Token refresh error:', error);
    return {
      success: false,
      error: {
        code: 'TOKEN_REFRESH_FAILED',
        message: 'Failed to refresh token',
        timestamp: new Date(),
      },
    };
  }
};

/**
 * Logout user by invalidating tokens
 */
export const logoutUser = async (userId: string, accessToken: string): Promise<void> => {
  try {
    // Remove refresh token from Redis
    await removeRefreshToken(userId);

    // Blacklist current access token
    await blacklistToken(accessToken);
  } catch (error) {
    console.error('Logout error:', error);
    throw new Error('Failed to logout user');
  }
};

/**
 * Hash password for storage
 */
export const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
};

/**
 * Verify password against hash
 */
export const verifyPassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};