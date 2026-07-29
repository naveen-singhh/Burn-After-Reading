import mongoose from 'mongoose';
import app from '../src/app.js';
import { config } from '../src/config/config.js';

async function ensureDatabaseConnection() {
  if (config.storageType !== 'mongodb') {
    return;
  }

  if (mongoose.connection.readyState === 1) {
    return;
  }

  await mongoose.connect(config.mongoUri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
}

export default async function handler(req, res) {
  try {
    await ensureDatabaseConnection();
  } catch (error) {
    console.error('MongoDB connection failed:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to connect to database',
    });
    return;
  }

  return app(req, res);
}
