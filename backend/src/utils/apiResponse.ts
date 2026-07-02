import type { Response } from 'express';
import type { ApiResponse, PaginationMeta } from '@sms/shared';

/** Send a standard success response with optional pagination metadata. */
export function sendSuccess<T>(
  res: Response,
  payload: { message?: string; data: T; pagination?: PaginationMeta; status?: number },
) {
  const body: ApiResponse<T> = {
    success: true,
    message: payload.message ?? 'OK',
    data: payload.data,
  };
  if (payload.pagination) body.pagination = payload.pagination;
  return res.status(payload.status ?? 200).json(body);
}

/** Build a PaginationMeta object from raw counts. */
export function buildPagination(
  page: number,
  limit: number,
  totalItems: number,
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
