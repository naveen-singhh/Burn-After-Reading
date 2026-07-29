import crypto from 'crypto';

/**
 * Cryptographic Utilities
 * Provides functions for high-entropy secure token generation.
 */

/**
 * Generates a cryptographically secure random token (64 hex characters / 256-bit entropy).
 * Using crypto.randomBytes ensures the token is non-deterministic and unguessable.
 * @returns {string} High-entropy secret access token
 */
export function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}
