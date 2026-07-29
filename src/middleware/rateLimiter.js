import rateLimit from 'express-rate-limit';
import { config } from '../config/config.js';

/**
 * Rate limiting middleware to prevent brute-force attacks and abuse.
 * Limits the number of secret creations from a single IP address.
 */
export const createSecretLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  message: {
    status: 'fail',
    error: 'Too many secret creation requests from this IP. Please try again after 15 minutes.',
  },
  keyGenerator: (req) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    return String(ip || 'unknown');
  },
});
