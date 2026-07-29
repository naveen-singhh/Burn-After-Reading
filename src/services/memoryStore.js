/**
 * In-Memory Secret & File Store
 * 
 * Provides an in-memory Map storage engine with atomic fetch-and-delete behavior
 * for both secret messages and file attachments.
 */
export class InMemorySecretStore {
  constructor() {
    /** @type {Map<string, { secret: string|null, file: { originalname: string, mimetype: string, size: number, data: string }|null, expiresAt: Date, createdAt: Date }>} */
    this.store = new Map();

    // Run garbage collection every 60 seconds
    this.gcInterval = setInterval(() => this.purgeExpiredSecrets(), 60 * 1000);
    if (this.gcInterval.unref) {
      this.gcInterval.unref();
    }
  }

  /**
   * Saves a new secret and/or file attachment in memory.
   * @param {string} token - Secret access token
   * @param {string|null} secret - Secret text message
   * @param {object|null} file - File object containing originalname, mimetype, size, data (base64)
   * @param {number} ttlSeconds - Time-to-live in seconds
   * @returns {Promise<{ token: string, expiresAt: Date }>}
   */
  async saveSecret(token, secret, file, ttlSeconds) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);

    this.store.set(token, {
      secret: secret || null,
      file: file || null,
      expiresAt,
      createdAt: now,
    });

    return { token, expiresAt };
  }

  /**
   * ATOMIC BURN-AFTER-READ RETRIEVAL
   * Fetches secret/file by token and IMMEDIATELY purges it from memory.
   * 
   * @param {string} token - Secret token
   * @returns {Promise<{ secret: string|null, file: object|null, createdAt: Date } | null>}
   */
  async getAndBurnSecret(token) {
    const record = this.store.get(token);

    if (!record) {
      return null;
    }

    // IMMEDIATELY DELETE FROM MEMORY (Burn process)
    this.store.delete(token);

    if (new Date() > record.expiresAt) {
      return null;
    }

    return {
      secret: record.secret,
      file: record.file,
      createdAt: record.createdAt,
    };
  }

  purgeExpiredSecrets() {
    const now = new Date();
    for (const [token, record] of this.store.entries()) {
      if (now > record.expiresAt) {
        this.store.delete(token);
      }
    }
  }

  clear() {
    this.store.clear();
  }
}

export const memorySecretStore = new InMemorySecretStore();
