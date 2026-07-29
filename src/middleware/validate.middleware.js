import { AppError } from '../utils/appError.js';

/**
 * Validates request payload for secret creation (POST /api/secrets)
 * Supports either text secret, uploaded file, or both!
 */
export function validateCreateSecret(req, res, next) {
  const { secret, ttl } = req.body || {};
  const file = req.file;

  const hasSecret = typeof secret === 'string' && secret.trim().length > 0;
  const hasFile = file && file.buffer && file.buffer.length > 0;

  if (!hasSecret && !hasFile) {
    return next(new AppError('Please provide either a secret message or attach a file', 400));
  }

  if (hasSecret && secret.length > 50000) {
    return next(new AppError('Secret message exceeds maximum length limit of 50,000 characters', 400));
  }

  if (ttl !== undefined) {
    const parsedTtl = Number(ttl);
    if (isNaN(parsedTtl) || parsedTtl <= 0 || !Number.isInteger(parsedTtl)) {
      return next(new AppError('Field "ttl" must be a positive integer representing seconds', 400));
    }
  }

  next();
}

/**
 * Validates request parameters for secret retrieval (GET /api/secrets/:token)
 */
export function validateGetSecret(req, res, next) {
  const { token } = req.params;

  if (!token || typeof token !== 'string' || token.trim().length === 0) {
    return next(new AppError('Valid secret token parameter is required', 400));
  }

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return next(new AppError('Invalid secret token format', 400));
  }

  next();
}
