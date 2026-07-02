import type { ErrorRequestHandler, Request, Response } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { logError } from '../config/logger.js';
import { env } from '../config/env.js';

/** Centralized error handler. Always responds with the spec error envelope. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let status = 500;
  let message = 'Internal server error';
  let errors: Array<{ field?: string; message: string }> | undefined;

  if (err instanceof ApiError) {
    status = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    status = 400;
    message = 'Validation failed';
    errors = err.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
  } else if (err instanceof SyntaxError && 'body' in err) {
    status = 400;
    message = 'Invalid JSON payload';
  } else if (err.name === 'UnauthorizedError') {
    status = 401;
    message = 'Invalid or missing token';
  } else {
    message = err.message || message;
  }

  // Don't leak stack traces in production.
  if (status >= 500) {
    logError(err.stack || err.message);
  }

  res.status(status).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(env.isDev ? { stack: err.stack } : {}),
  });
};

/** 404 handler for unmatched routes. */
export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ success: false, message: 'Resource not found', errors: [] });
}
