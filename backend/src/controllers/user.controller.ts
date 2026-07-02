import type { Request, Response } from 'express';
import { authService } from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { z } from 'zod';
import { PASSWORD_REGEX, PASSWORD_RULES_HINT } from '@sms/shared';
import { hashPassword, comparePassword } from '../utils/password.js';
import { db } from '../database/client.js';
import { users } from '../database/schema.js';
import { eq } from 'drizzle-orm';
import path from 'node:path';

const updateProfileSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().regex(PASSWORD_REGEX, PASSWORD_RULES_HINT),
});

/** GET /api/users/me (alias of /api/auth/me but with avatar URL etc.) */
export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const user = await authService.getMe(req.user.id);
  return sendSuccess(res, { message: 'Profile retrieved', data: user });
});

/** PUT /api/users/me */
export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const parsed = updateProfileSchema.parse(req.body);
  const user = await authService.updateProfile(req.user.id, parsed);
  return sendSuccess(res, { message: 'Profile updated', data: user });
});

/** PUT /api/users/me/password */
export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

  const [user] = await db.select().from(users).where(eq(users.id, req.user.id)).limit(1);
  if (!user) throw ApiError.notFound('User not found');

  const ok = await comparePassword(currentPassword, user.password);
  if (!ok) throw ApiError.badRequest('Current password is incorrect');

  const passwordHash = await hashPassword(newPassword);
  await db.update(users).set({ password: passwordHash }).where(eq(users.id, req.user.id));

  return sendSuccess(res, { message: 'Password changed', data: null });
});

/** POST /api/users/me/avatar (multipart file) */
export const uploadAvatar = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  if (!req.file) throw ApiError.badRequest('No file uploaded');

  const filename = path.basename(req.file.path);
  const avatarUrl = `/uploads/${filename}`;
  const user = await authService.updateProfile(req.user.id, { avatarUrl });
  return sendSuccess(res, { message: 'Avatar uploaded', data: user });
});
