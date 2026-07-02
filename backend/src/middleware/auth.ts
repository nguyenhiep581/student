import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import type { Role } from '@sms/shared';

export interface JwtAccessPayload {
  sub: number;
  email: string;
  role: Role;
  firstName?: string;
  lastName?: string;
}

/** Require a valid access token; populates `req.user`. */
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return next(ApiError.unauthorized('Missing access token'));
  }
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as unknown as JwtAccessPayload;
    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      firstName: payload.firstName,
      lastName: payload.lastName,
    };
    next();
  } catch {
    next(ApiError.unauthorized('Invalid or expired access token'));
  }
}

/**
 * Role-based access control. Usage: `authorize('ADMIN')` or
 * `authorize('ADMIN', 'TEACHER')`.
 */
export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden('You do not have permission to perform this action'));
    }
    next();
  };
}
