import { z } from 'zod';

/** User roles for Role Based Access Control. */
export const RoleEnum = z.enum(['ADMIN', 'TEACHER', 'STUDENT']);
export type Role = z.infer<typeof RoleEnum>;

/** Student lifecycle status. */
export const StudentStatusEnum = z.enum(['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED']);
export type StudentStatus = z.infer<typeof StudentStatusEnum>;

/** Enrollment lifecycle status. */
export const EnrollmentStatusEnum = z.enum(['ENROLLED', 'COMPLETED', 'DROPPED', 'TRANSFERRED']);
export type EnrollmentStatus = z.infer<typeof EnrollmentStatusEnum>;

/** Person gender. */
export const GenderEnum = z.enum(['MALE', 'FEMALE', 'OTHER']);
export type Gender = z.infer<typeof GenderEnum>;

/** Letter grade scale used by the grade computation. */
export const LetterGradeEnum = z.enum(['A', 'B', 'C', 'D', 'F']);
export type LetterGrade = z.infer<typeof LetterGradeEnum>;

/** Audit log action categories. */
export const AuditActionEnum = z.enum([
  'CREATE',
  'UPDATE',
  'DELETE',
  'LOGIN',
  'LOGOUT',
  'IMPORT',
  'EXPORT',
  'BULK_DELETE',
]);
export type AuditAction = z.infer<typeof AuditActionEnum>;
