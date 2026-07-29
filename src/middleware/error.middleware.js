import { AppError } from '../utils/appError.js';

/**
 * 404 Route Not Found Handler
 */
export function notFoundHandler(req, res, next) {
  next(new AppError(`Cannot find ${req.originalUrl} on this server`, 404));
}

/**
 * Global Centralized Error Handling Middleware
 * Catch-all handler for operational errors and uncaught exceptions.
 */
export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const status = err.status || 'error';

  // Ensure JSON response format is consistent across all API responses
  const response = {
    status,
    message: err.message || 'Internal Server Error',
  };

  // Include stack trace only in development environment
  if (process.env.NODE_ENV === 'development' && statusCode === 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}
