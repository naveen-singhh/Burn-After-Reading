import { Router } from 'express';
import { createSecret, getSecretAndBurn } from '../controllers/secret.controller.js';
import { validateCreateSecret, validateGetSecret } from '../middleware/validate.middleware.js';
import { handleFileUpload } from '../middleware/upload.middleware.js';
import { createSecretLimiter } from '../middleware/rateLimiter.js';

const router = Router();

/**
 * @route   POST /api/secrets
 * @desc    Create a new burn-after-reading secret message or file attachment
 * @access  Public (Rate limited)
 */
router.post('/secrets', createSecretLimiter, handleFileUpload, validateCreateSecret, createSecret);

/**
 * @route   GET /api/secrets/:token
 * @desc    Retrieve secret and file, and IMMEDIATELY burn them permanently
 * @access  Public
 */
router.get('/secrets/:token', validateGetSecret, getSecretAndBurn);

export default router;
