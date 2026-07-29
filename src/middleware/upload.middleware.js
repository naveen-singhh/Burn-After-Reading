import multer from 'multer';
import { AppError } from '../utils/appError.js';

// Configure multer memory storage so file buffers are kept securely in RAM
const storage = multer.memoryStorage();

// File size limit: 10 MB max per file upload
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (req, file, cb) => {
    // Accept any file type (images, documents, archives, code, etc.)
    cb(null, true);
  },
}).single('file');

/**
 * Express wrapper for handling Multer errors cleanly with AppError
 */
export function handleFileUpload(req, res, next) {
  uploadMiddleware(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('File size exceeds the maximum limit of 10MB', 400));
      }
      return next(new AppError(`File upload error: ${err.message}`, 400));
    } else if (err) {
      return next(err);
    }
    next();
  });
}
