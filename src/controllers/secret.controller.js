import { secretService } from '../services/secret.service.js';

/**
 * Controller handling secret and file creation.
 * Endpoint: POST /api/secrets
 */
export async function createSecret(req, res, next) {
  try {
    const { secret, ttl } = req.body || {};
    const file = req.file;

    const host = req.get('host');
    const protocol = req.protocol || (req.headers['x-forwarded-proto'] ? req.headers['x-forwarded-proto'].split(',')[0] : 'https');
    const requestBaseUrl = host ? `${protocol}://${host}` : undefined;

    const result = await secretService.createSecret(secret, file, ttl, requestBaseUrl);

    return res.status(201).json({
      status: 'success',
      message: 'Secret created successfully. It will self-destruct upon first reading.',
      data: {
        token: result.token,
        retrievalUrl: result.retrievalUrl,
        expiresAt: result.expiresAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Controller handling secret retrieval and instant burning.
 * Endpoint: GET /api/secrets/:token
 */
export async function getSecretAndBurn(req, res, next) {
  try {
    const { token } = req.params;
    const result = await secretService.getAndBurnSecret(token);

    return res.status(200).json({
      status: 'success',
      message: 'Secret retrieved and permanently deleted from storage.',
      data: {
        secret: result.secret,
        file: result.file, // Contains { originalname, mimetype, size, data (base64) }
        createdAt: result.createdAt,
        burnedAt: new Date(),
      },
    });
  } catch (error) {
    next(error);
  }
}
