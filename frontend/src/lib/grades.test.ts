import { describe, it, expect } from 'vitest';
import { computeGrade, computeGpa, letterFor } from '@sms/shared';

describe('grade computation (shared)', () => {
  it('weights midterm 0.3 / final 0.5 / assignment 0.2', () => {
    expect(computeGrade({ midterm: 80, final: 90, assignment: 100 }).average).toBe(89);
    expect(computeGrade({ midterm: 100, final: 100, assignment: 100 }).average).toBe(100);
    expect(computeGrade({ midterm: 0, final: 0, assignment: 0 }).average).toBe(0);
  });

  it('maps to letter thresholds', () => {
    expect(letterFor(95)).toBe('A');
    expect(letterFor(90)).toBe('A');
    expect(letterFor(89.9)).toBe('B');
    expect(letterFor(80)).toBe('B');
    expect(letterFor(70)).toBe('C');
    expect(letterFor(60)).toBe('D');
    expect(letterFor(59)).toBe('F');
  });

  it('computes credit-weighted GPA', () => {
    // A (4.0) for 4 credits + C (2.0) for 2 credits = (16+4)/6 = 3.33
    expect(computeGpa([
      { letter: 'A', credit: 4 },
      { letter: 'C', credit: 2 },
    ])).toBeCloseTo(3.33, 1);
  });

  it('returns 0 GPA with no courses', () => {
    expect(computeGpa([])).toBe(0);
  });
});
