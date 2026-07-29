import { SecretModel } from '../models/Secret.js';

export class MongoSecretStore {
  async saveSecret(token, secret, file, ttlSeconds) {
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    const doc = await SecretModel.create({
      token,
      secret: secret || null,
      file: file || null,
      expiresAt,
    });

    return {
      token: doc.token,
      expiresAt: doc.expiresAt,
    };
  }

  async getAndBurnSecret(token) {
    const doc = await SecretModel.findOneAndDelete({
      token,
      expiresAt: { $gt: new Date() },
    });

    if (!doc) {
      return null;
    }

    return {
      secret: doc.secret,
      file: doc.file,
      createdAt: doc.createdAt,
    };
  }
}

export const mongoSecretStore = new MongoSecretStore();
