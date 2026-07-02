import { paginationSchema } from '@sms/shared';
import type { PaginationParams } from '@sms/shared';

/** Parse + validate the standard list query string (?page&limit&search&sort&filter). */
export function parseListQuery(query: Record<string, unknown>): PaginationParams {
  const parsed = paginationSchema.safeParse(query);
  if (!parsed.success) {
    // Fall back to safe defaults; individual endpoints can be stricter.
    return { page: 1, limit: 10 };
  }
  return parsed.data;
}

/**
 * Convert a sort string like "-createdAt" or "name" to a tuple of
 * [columnName, direction] usable by the caller against a known column map.
 */
export function parseSort(
  sort: string | undefined,
  columnMap: Record<string, string>,
  fallback: [string, 'asc' | 'desc'] = ['id', 'desc'],
): [string, 'asc' | 'desc'] {
  if (!sort) return fallback;
  const dir: 'asc' | 'desc' = sort.startsWith('-') ? 'desc' : 'asc';
  const key = sort.replace(/^-/, '');
  const column = columnMap[key] ?? columnMap[Object.keys(columnMap)[0]] ?? 'id';
  return [column, dir];
}

/** Parse a `filter` query string of the form "status:ACTIVE;departmentId:3". */
export function parseFilter(filter: string | undefined): Record<string, string> {
  if (!filter) return {};
  const out: Record<string, string> = {};
  for (const part of filter.split(';')) {
    const [k, v] = part.split(':');
    if (k && v !== undefined) out[k.trim()] = v.trim();
  }
  return out;
}
