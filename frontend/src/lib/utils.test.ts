import { describe, it, expect } from 'vitest';
import { formatDate, formatDateTime, toQuery, cn } from './utils';

describe('lib/utils', () => {
  describe('formatDate', () => {
    it('formats an ISO date string', () => {
      const out = formatDate('2024-03-15T10:00:00Z');
      expect(out).toMatch(/2024/);
      expect(out).toMatch(/Mar/);
      expect(out).toMatch(/15/);
    });

    it('formats a DB-style date string (space separator)', () => {
      const out = formatDate('2024-03-15 10:00:00');
      expect(out).toMatch(/2024/);
    });

    it('returns em dash for empty values', () => {
      expect(formatDate(null)).toBe('—');
      expect(formatDate(undefined)).toBe('—');
      expect(formatDate('')).toBe('—');
    });

    it('returns the raw value for an unparseable string', () => {
      expect(formatDate('not-a-date')).toBe('not-a-date');
    });
  });

  describe('formatDateTime', () => {
    it('formats an ISO datetime with time', () => {
      const out = formatDateTime('2024-03-15T10:30:00Z');
      expect(out).toMatch(/2024/);
    });
  });

  describe('toQuery', () => {
    it('builds a query string skipping empty values', () => {
      expect(toQuery({ page: 1, limit: 10, search: '', sort: undefined })).toBe('?page=1&limit=10');
    });

    it('returns empty string when all values empty', () => {
      expect(toQuery({ a: '', b: undefined, c: null })).toBe('');
    });
  });

  describe('cn', () => {
    it('merges and dedupes conflicting tailwind classes', () => {
      expect(cn('px-2', 'px-4', 'text-sm')).toBe('px-4 text-sm');
    });

    it('handles conditional falsy values', () => {
      expect(cn('a', false && 'b', undefined, 'c')).toBe('a c');
    });
  });
});
