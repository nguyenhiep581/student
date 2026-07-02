import { describe, it, expect } from 'vitest';
import { computeGrade, computeGpa } from '@sms/shared';

describe('grade computation', () => {
  it('computes weighted average with the configured weights', () => {
    // weights: midterm 0.3, final 0.5, assignment 0.2
    const g = computeGrade({ midterm: 80, final: 90, assignment: 100 });
    // 80*.3 + 90*.5 + 100*.2 = 24 + 45 + 20 = 89
    expect(g.average).toBe(89);
  });

  it('maps average to letter grade correctly', () => {
    expect(computeGrade({ midterm: 95, final: 95, assignment: 95 }).letter).toBe('A');
    expect(computeGrade({ midterm: 85, final: 85, assignment: 85 }).letter).toBe('B');
    expect(computeGrade({ midterm: 75, final: 75, assignment: 75 }).letter).toBe('C');
    expect(computeGrade({ midterm: 65, final: 65, assignment: 65 }).letter).toBe('D');
    expect(computeGrade({ midterm: 50, final: 50, assignment: 50 }).letter).toBe('F');
  });

  it('computes GPA as a credit-weighted average on a 4.0 scale', () => {
    const gpa = computeGpa([
      { letter: 'A', credit: 4 }, // 4.0 * 4 = 16
      { letter: 'B', credit: 3 }, // 3.0 * 3 = 9
    ]);
    // (16 + 9) / (4 + 3) = 25 / 7 ≈ 3.57
    expect(gpa).toBeCloseTo(3.57, 1);
  });

  it('returns 0 GPA for no graded courses', () => {
    expect(computeGpa([])).toBe(0);
  });
});
