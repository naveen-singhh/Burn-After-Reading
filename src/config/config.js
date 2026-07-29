import dotenv from 'dotenv';
dotenv.config();

/**
 * Application Configuration Module
 * Loads environment variables with sensible production defaults.
 */
export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  storageType: (process.env.STORAGE_TYPE || 'memory').toLowerCase(), // 'memory' or 'mongodb'
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/burn_after_reading',
  defaultTtlSeconds: parseInt(process.env.DEFAULT_TTL_SECONDS || '86400', 10), // 24 hours
  maxTtlSeconds: 7 * 24 * 60 * 60, // 7 days max allowed TTL
  baseUrl: process.env.BASE_URL || 'http://localhost:3000',
  rateLimitWindowMs: 15 * 60 * 1000, // 15 minutes
  rateLimitMaxRequests: 30, // 30 secret creations per IP per window
};
