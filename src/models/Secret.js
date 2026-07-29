import mongoose from 'mongoose';

const secretSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    secret: {
      type: String,
      default: null,
    },
    file: {
      originalname: String,
      mimetype: String,
      size: Number,
      data: String, // Base64 encoded file data
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const SecretModel = mongoose.model('Secret', secretSchema);
