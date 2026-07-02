import { z } from 'zod';
import type { LetterGrade } from './enums.js';

/** Standard success envelope returned by every API endpoint. */
export interface ApiResponse<T = unknown> {
  success: true;
  message: string;
  data: T;
  pagination?: PaginationMeta;
}

/** Standard error envelope. */
export interface ApiErrorResponse {
  success: false;
  message: string;
  errors: Array<{ field?: string; message: string }>;
}

/** Pagination metadata returned alongside list responses. */
export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export const paginationMetaSchema = z.object({
  page: z.number(),
  limit: z.number(),
  totalItems: z.number(),
  totalPages: z.number(),
  hasNextPage: z.boolean(),
  hasPrevPage: z.boolean(),
});

/** Auth response returned by login / register / refresh. */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number; // seconds until access token expires
}

export interface AuthUser {
  id: number;
  email: string;
  role: 'ADMIN' | 'TEACHER' | 'STUDENT';
  firstName?: string;
  lastName?: string;
}

export interface AuthResponse {
  user: AuthUser;
  tokens: AuthTokens;
}

/** A single computed grade row used by frontend + backend. */
export interface ComputedGrade {
  average: number;
  letter: LetterGrade;
  gpa: number;
}
