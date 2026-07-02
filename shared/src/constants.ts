/** Shared validation constants reused by backend validators and frontend forms. */

/** Phone: optional, but if provided must be 7-20 digits, spaces, +, -, () allowed. */
export const PHONE_REGEX = /^[+]?[0-9\s\-()]{7,20}$/;

/** Minimum password complexity: 8+ chars, at least one letter and one number. */
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

/** Default password rules message shown on forms. */
export const PASSWORD_RULES_HINT =
  'Password must be at least 8 characters and include a letter and a number.';

/** Pagination defaults for list endpoints. */
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
} as const;

/** Weights used by grade computation (must total 1.0). */
export const GRADE_WEIGHTS = {
  midterm: 0.3,
  final: 0.5,
  assignment: 0.2,
} as const;

/** Letter grade thresholds applied to the weighted average (0-100). */
export const GRADE_THRESHOLDS = [
  { letter: 'A' as const, min: 90 },
  { letter: 'B' as const, min: 80 },
  { letter: 'C' as const, min: 70 },
  { letter: 'D' as const, min: 60 },
  { letter: 'F' as const, min: 0 },
];

/** GPA scale mapping (4.0 scale). */
export const GPA_BY_LETTER: Record<string, number> = {
  A: 4.0,
  B: 3.0,
  C: 2.0,
  D: 1.0,
  F: 0.0,
};
