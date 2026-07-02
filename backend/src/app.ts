import express, { type Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import swaggerUi from 'swagger-ui-express';

import { env } from './config/env.js';
import { httpLogger } from './config/logger.js';
import { swaggerSpec } from './config/swagger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

export function createApp(): Application {
  const app = express();

  // Trust proxy so req.ip reflects the real client behind a reverse proxy.
  app.set('trust proxy', 1);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(httpLogger);

  // Serve uploaded files (avatars) statically.
  app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR)));

  // General rate limiter (100 req/min per IP).
  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: env.isTest ? 10000 : 100,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  // Health + API routes.
  app.use('/api', apiRoutes);

  // Swagger UI at /api/docs.
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // 404 + centralized error handler (must be last).
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
