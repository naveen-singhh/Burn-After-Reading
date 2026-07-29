import { config } from '../config/config.js';
import { memorySecretStore } from './memoryStore.js';
import { mongoSecretStore } from './mongoStore.js';
import { generateToken } from '../utils/crypto.js';
import { AppError } from '../utils/appError.js';

export class SecretService {
  getStore() {
    if (config.storageType === 'mongodb') {
      return mongoSecretStore;
    }
    return memorySecretStore;
  }

  /**
   * Creates a new secret message and/or attached secret file.
   * 
   * @param {string|null} secretContent - Plaintext secret message
   * @param {object|null} fileMulter - Express Multer file object
   * @param {number} [ttlSeconds] - Custom TTL in seconds
   */
  async createSecret(secretContent, fileMulter, ttlSeconds) {
    const hasSecret = secretContent && typeof secretContent === 'string' && secretContent.trim() !== '';
    const hasFile = fileMulter && fileMulter.buffer;

    if (!hasSecret && !hasFile) {
      throw new AppError('Secret message body or file attachment must be provided', 400);
    }

    let filePayload = null;
    if (hasFile) {
      filePayload = {
        originalname: fileMulter.originalname,
        mimetype: fileMulter.mimetype,
        size: fileMulter.size,
        data: fileMulter.buffer.toString('base64'),
      };
    }

    const effectiveTtl = ttlSeconds && !isNaN(ttlSeconds)
      ? Math.min(Math.max(1, parseInt(ttlSeconds, 10)), config.maxTtlSeconds)
      : config.defaultTtlSeconds;

    const token = generateToken();
    const store = this.getStore();
    const result = await store.saveSecret(token, hasSecret ? secretContent.trim() : null, filePayload, effectiveTtl);

    // FIX: retrievalUrl now points to the Web HTML Page for human recipients (/secret/:token)
    const retrievalUrl = `${config.baseUrl}/secret/${token}`;

    return {
      token: result.token,
      retrievalUrl,
      expiresAt: result.expiresAt,
    };
  }

  async getAndBurnSecret(token) {
    if (!token || typeof token !== 'string' || token.trim() === '') {
      throw new AppError('Token parameter is required', 400);
    }

    const store = this.getStore();
    const result = await store.getAndBurnSecret(token);

    if (!result) {
      throw new AppError('Secret not found or has already been burned', 404);
    }

    return result;
  }
}

export const secretService = new SecretService();
