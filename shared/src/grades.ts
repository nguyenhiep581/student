import type { ComputedGrade } from './api.js';
import type { LetterGrade } from './enums.js';
import { GRADE_THRESHOLDS, GRADE_WEIGHTS, GPA_BY_LETTER } from './constants.js';

/**
 * Compute the weighted average, letter grade, and GPA contribution for a set
 * of raw grade components. Shared so the backend (authoritative) and the
 * frontend (live preview) agree on values.
 */
export function computeGrade(input: {
  midterm: number;
  final: number;
  assignment: number;
}): ComputedGrade {
  const { midterm, final, assignment } = input;

  const average = round2(
    midterm * GRADE_WEIGHTS.midterm +
      final * GRADE_WEIGHTS.final +
      assignment * GRADE_WEIGHTS.assignment,
  );

  const letter = letterFor(average);
  const gpa = GPA_BY_LETTER[letter] ?? 0;

  return { average, letter, gpa };
}

export function letterFor(average: number): LetterGrade {
  for (const t of GRADE_THRESHOLDS) {
    if (average >= t.min) return t.letter;
  }
  return 'F';
}

/**
 * Compute a student's cumulative GPA across completed enrollments using
 * course credits as weights. Returns a value on a 4.0 scale.
 */
export function computeGpa(
  rows: Array<{ letter: LetterGrade; credit: number }>,
): number {
  const totalCredits = rows.reduce((sum, r) => sum + r.credit, 0);
  if (totalCredits === 0) return 0;
  const weighted = rows.reduce((sum, r) => sum + GPA_BY_LETTER[r.letter] * r.credit, 0);
  return round2(weighted / totalCredits);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
