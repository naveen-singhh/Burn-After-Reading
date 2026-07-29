import mongoose from 'mongoose';
import app from './app.js';
import { config } from './config/config.js';

let server;

async function startServer() {
  try {
    // If configured for MongoDB storage, connect to MongoDB
    if (config.storageType === 'mongodb') {
      console.log(`[STORAGE] Connecting to MongoDB at ${config.mongoUri}...`);
      await mongoose.connect(config.mongoUri);
      console.log('[STORAGE] Successfully connected to MongoDB database.');
    } else {
      console.log('[STORAGE] Using fast, zero-dependency In-Memory Store.');
    }

    // Start Express HTTP Server
    server = app.listen(config.port, () => {
      console.log(`====================================================`);
      console.log(`  🔥 BURN AFTER READING SECRET SERVICE IS RUNNING 🔥`);
      console.log(`====================================================`);
      console.log(`  Environment : ${config.nodeEnv}`);
      console.log(`  Port        : ${config.port}`);
      console.log(`  Base URL    : ${config.baseUrl}`);
      console.log(`  Storage Engine : ${config.storageType.toUpperCase()}`);
      console.log(`====================================================`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful Shutdown handler
async function gracefulShutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      console.log('HTTP server closed.');
      if (config.storageType === 'mongodb' && mongoose.connection.readyState === 1) {
        await mongoose.connection.close();
        console.log('MongoDB connection closed.');
      }
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

startServer();
