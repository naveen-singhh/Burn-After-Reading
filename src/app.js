import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';

import secretRoutes from './routes/secret.routes.js';
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.set('trust proxy', true);

app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);

app.use(cors());

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const publicPath = path.join(__dirname, '../public');

// Web HTML Route for human secret link recipients
app.get('/secret/:token', (req, res) => {
  res.sendFile(path.join(publicPath, 'secret.html'));
});

// Serve static assets from public/ folder
app.use(express.static(publicPath));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Routes
app.use('/api', secretRoutes);

// Catch 404 routes
app.use(notFoundHandler);

// Global Error Handler
app.use(errorHandler);

export default app;
