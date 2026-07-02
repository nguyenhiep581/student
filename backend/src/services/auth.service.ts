import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db } from '../database/client.js';
import { users } from '../database/schema.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { comparePassword, hashPassword, hashToken, verifyToken } from '../utils/password.js';
import { durationToSeconds } from '../utils/duration.js';
import type { JwtAccessPayload } from '../middleware/auth.js';
import type { AuthResponse, AuthUser, AuthTokens, Role } from '@sms/shared';

export const ACCESS_EXPIRES_SECONDS = durationToSeconds(env.JWT_EXPIRES_IN);
export const REFRESH_EXPIRES_SECONDS = durationToSeconds(env.JWT_REFRESH_EXPIRES_IN);

type UserRow = typeof users.$inferSelect;

function signAccessToken(user: Pick<UserRow, 'id' | 'email' | 'role' | 'firstName' | 'lastName'>): string {
  const payload: JwtAccessPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    firstName: user.firstName ?? undefined,
    lastName: user.lastName ?? undefined,
  };
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: ACCESS_EXPIRES_SECONDS });
}

function signRefreshToken(user: Pick<UserRow, 'id' | 'email' | 'role'>): string {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    env.JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES_SECONDS },
  );
}

function toAuthUser(u: UserRow): AuthUser {
  return {
    id: u.id,
    email: u.email,
    role: u.role,
    firstName: u.firstName ?? undefined,
    lastName: u.lastName ?? undefined,
  };
}

export const authService = {
  /** Validate credentials and return tokens + user. */
  async login(email: string, password: string): Promise<AuthResponse> {
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) throw ApiError.unauthorized('Invalid email or password');

    const ok = await comparePassword(password, user.password);
    if (!ok) throw ApiError.unauthorized('Invalid email or password');

    return this.issueTokens(user);
  },

  /** Issue a new access + refresh pair and persist the hashed refresh token. */
  async issueTokens(user: UserRow): Promise<AuthResponse> {
    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    const refreshTokenHash = await hashToken(refreshToken);

    await db.update(users).set({ refreshTokenHash }).where(eq(users.id, user.id));

    const tokens: AuthTokens = {
      accessToken,
      refreshToken,
      expiresIn: ACCESS_EXPIRES_SECONDS,
    };
    return { user: toAuthUser(user), tokens };
  },

  /** Exchange a valid refresh token for a new access + refresh pair (rotation). */
  async refresh(refreshToken: string): Promise<AuthResponse> {
    let payload: { sub: number; email: string; role: Role };
    try {
      payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as unknown as typeof payload;
    } catch {
      throw ApiError.unauthorized('Invalid or expired refresh token');
    }

    const [user] = await db.select().from(users).where(eq(users.id, payload.sub)).limit(1);
    if (!user || !user.refreshTokenHash) {
      throw ApiError.unauthorized('Invalid refresh token');
    }

    const matched = await verifyToken(refreshToken, user.refreshTokenHash);
    if (!matched) throw ApiError.unauthorized('Invalid refresh token');

    return this.issueTokens(user);
  },

  /** Invalidate the refresh token on the user record. */
  async logout(userId: number): Promise<void> {
    await db.update(users).set({ refreshTokenHash: null }).where(eq(users.id, userId));
  },

  /** Get current user profile. */
  async getMe(userId: number): Promise<AuthUser> {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) throw ApiError.notFound('User not found');
    return toAuthUser(user);
  },

  /** Register a new user (used by seed + optional registration endpoint). */
  async register(input: {
    email: string;
    password: string;
    role: Role;
    firstName?: string;
    lastName?: string;
  }): Promise<AuthResponse> {
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);
    if (existing) throw ApiError.conflict('Email already registered');

    const passwordHash = await hashPassword(input.password);
    const [user] = await db
      .insert(users)
      .values({
        email: input.email,
        password: passwordHash,
        role: input.role,
        firstName: input.firstName ?? null,
        lastName: input.lastName ?? null,
      })
      .returning();

    return this.issueTokens(user);
  },

  /** Update profile fields (name, avatar). */
  async updateProfile(
    userId: number,
    patch: { firstName?: string; lastName?: string; avatarUrl?: string | null },
  ): Promise<AuthUser> {
    const [user] = await db
      .update(users)
      .set(patch)
      .where(eq(users.id, userId))
      .returning();
    if (!user) throw ApiError.notFound('User not found');
    return toAuthUser(user);
  },
};
