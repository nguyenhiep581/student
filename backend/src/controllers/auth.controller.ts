import type { Request, Response } from 'express';
import { authService } from '../services/auth.service.js';
import { recordAudit } from '../services/audit.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

/** POST /api/auth/login */
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  await recordAudit({
    userId: result.user.id,
    action: 'LOGIN',
    entity: 'auth',
    description: `${result.user.email} logged in`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Login successful', data: result });
});

/** POST /api/auth/register (admin-only in practice; open for seeding/dev) */
export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.register(req.body);
  await recordAudit({
    userId: result.user.id,
    action: 'CREATE',
    entity: 'user',
    entityId: result.user.id,
    description: `Registered user ${result.user.email}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Account created', data: result, status: 201 });
});

/** POST /api/auth/refresh */
export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw ApiError.badRequest('Refresh token is required');
  const result = await authService.refresh(refreshToken);
  return sendSuccess(res, { message: 'Token refreshed', data: result });
});

/** POST /api/auth/logout */
export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (req.user) {
    await authService.logout(req.user.id);
    await recordAudit({
      userId: req.user.id,
      action: 'LOGOUT',
      entity: 'auth',
      description: `${req.user.email} logged out`,
      ip: req.ip,
    });
  }
  return sendSuccess(res, { message: 'Logout successful', data: null });
});

/** GET /api/auth/me */
export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const user = await authService.getMe(req.user.id);
  return sendSuccess(res, { message: 'Current user', data: user });
});
