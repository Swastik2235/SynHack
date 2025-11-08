import jwt from 'jsonwebtoken';
import type { StringValue } from 'ms';
import { config } from 'dotenv';
import redisClient from '../config/redis.js';

config();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

export interface JWTPayload {
  userId: string;
  studentId: string;
  role: 'resident' | 'admin' | 'worker';
  email: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/**
 * Generate JWT access token
 */
export const generateAccessToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN as StringValue,
    issuer: 'vnit-hostel-grievance',
    audience: 'vnit-hostel-users',
  });
};

/**
 * Generate JWT refresh token
 */
export const generateRefreshToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, JWT_REFRESH_SECRET, {
    expiresIn: JWT_REFRESH_EXPIRES_IN as StringValue,
    issuer: 'vnit-hostel-grievance',
    audience: 'vnit-hostel-users',
  });
};

/**
 * Generate both access and refresh tokens
 */
export const generateTokenPair = (payload: JWTPayload): TokenPair => {
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);
  
  return { accessToken, refreshToken };
};

/**
 * Verify JWT access token
 */
export const verifyAccessToken = (token: string): JWTPayload => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      issuer: 'vnit-hostel-grievance',
      audience: 'vnit-hostel-users',
    }) as JWTPayload;
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired access token');
  }
};

/**
 * Verify JWT refresh token
 */
export const verifyRefreshToken = (token: string): JWTPayload => {
  try {
    const decoded = jwt.verify(token, JWT_REFRESH_SECRET, {
      issuer: 'vnit-hostel-grievance',
      audience: 'vnit-hostel-users',
    }) as JWTPayload;
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired refresh token');
  }
};

/**
 * Ensure Redis client is connected
 */
const ensureRedisConnected = async (): Promise<void> => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
};

/**
 * Store refresh token in Redis with expiration
 */
export const storeRefreshToken = async (userId: string, refreshToken: string): Promise<void> => {
  try {
    await ensureRedisConnected();
    const key = `refresh_token:${userId}`;
    // Store for 7 days (same as token expiration)
    await redisClient.setEx(key, 7 * 24 * 60 * 60, refreshToken);
  } catch (error) {
    console.error('Error storing refresh token:', error);
    throw new Error('Failed to store refresh token');
  }
};

/**
 * Get refresh token from Redis
 */
export const getStoredRefreshToken = async (userId: string): Promise<string | null> => {
  try {
    await ensureRedisConnected();
    const key = `refresh_token:${userId}`;
    return await redisClient.get(key);
  } catch (error) {
    console.error('Error retrieving refresh token:', error);
    return null;
  }
};

/**
 * Remove refresh token from Redis
 */
export const removeRefreshToken = async (userId: string): Promise<void> => {
  try {
    await ensureRedisConnected();
    const key = `refresh_token:${userId}`;
    await redisClient.del(key);
  } catch (error) {
    console.error('Error removing refresh token:', error);
  }
};

/**
 * Blacklist access token (for logout)
 */
export const blacklistToken = async (token: string): Promise<void> => {
  try {
    await ensureRedisConnected();
    const decoded = jwt.decode(token) as any;
    if (decoded && decoded.exp) {
      const ttl = decoded.exp - Math.floor(Date.now() / 1000);
      if (ttl > 0) {
        await redisClient.setEx(`blacklist:${token}`, ttl, 'true');
      }
    }
  } catch (error) {
    console.error('Error blacklisting token:', error);
  }
};

/**
 * Check if token is blacklisted
 */
export const isTokenBlacklisted = async (token: string): Promise<boolean> => {
  try {
    await ensureRedisConnected();
    const result = await redisClient.get(`blacklist:${token}`);
    return result === 'true';
  } catch (error) {
    console.error('Error checking blacklisted token:', error);
    return false;
  }
};