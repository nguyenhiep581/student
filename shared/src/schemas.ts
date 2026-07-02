import { z } from 'zod';
import {
  RoleEnum,
  StudentStatusEnum,
  EnrollmentStatusEnum,
  GenderEnum,
  LetterGradeEnum,
} from './enums.js';
import { PHONE_REGEX, PASSWORD_REGEX, PASSWORD_RULES_HINT } from './constants.js';

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().regex(PASSWORD_REGEX, PASSWORD_RULES_HINT),
  role: RoleEnum.default('STUDENT'),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});
export type RefreshInput = z.infer<typeof refreshSchema>;

/* ------------------------------------------------------------------ */
/* Departments                                                         */
/* ------------------------------------------------------------------ */

export const createDepartmentSchema = z.object({
  name: z.string().min(1, 'Name is required').max(150),
  description: z.string().max(1000).optional().default(''),
});
export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;

export const updateDepartmentSchema = createDepartmentSchema.partial();
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;

/* ------------------------------------------------------------------ */
/* Students                                                            */
/* ------------------------------------------------------------------ */

export const createStudentSchema = z.object({
  studentCode: z
    .string()
    .min(1, 'Student code is required')
    .max(50)
    .regex(/^[A-Za-z0-9-]+$/, 'Student code may only contain letters, numbers and hyphens'),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  gender: GenderEnum,
  dateOfBirth: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date of birth'),
  email: z.string().email('Invalid email address'),
  phone: z
    .string()
    .refine((v) => v === '' || PHONE_REGEX.test(v), 'Invalid phone number')
    .optional()
    .or(z.literal(''))
    .transform((v) => (v ? v : null)),
  address: z.string().max(255).optional().nullable().default(null),
  status: StudentStatusEnum.default('ACTIVE'),
  departmentId: z.number().int().positive(),
});
export type CreateStudentInput = z.infer<typeof createStudentSchema>;

export const updateStudentSchema = createStudentSchema.partial();
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;

/* ------------------------------------------------------------------ */
/* Teachers                                                            */
/* ------------------------------------------------------------------ */

export const createTeacherSchema = z.object({
  teacherCode: z
    .string()
    .min(1, 'Teacher code is required')
    .max(50)
    .regex(/^[A-Za-z0-9-]+$/, 'Teacher code may only contain letters, numbers and hyphens'),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email('Invalid email address'),
  phone: z
    .string()
    .refine((v) => v === '' || PHONE_REGEX.test(v), 'Invalid phone number')
    .optional()
    .or(z.literal(''))
    .transform((v) => (v ? v : null)),
  departmentId: z.number().int().positive(),
});
export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;

export const updateTeacherSchema = createTeacherSchema.partial();
export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>;

/* ------------------------------------------------------------------ */
/* Courses                                                             */
/* ------------------------------------------------------------------ */

export const createCourseSchema = z.object({
  courseCode: z
    .string()
    .min(1, 'Course code is required')
    .max(50)
    .regex(/^[A-Za-z0-9-]+$/, 'Course code may only contain letters, numbers and hyphens'),
  name: z.string().min(1).max(200),
  credit: z.number().min(0).max(20),
  departmentId: z.number().int().positive(),
  teacherId: z.number().int().positive().nullable().optional().default(null),
});
export type CreateCourseInput = z.infer<typeof createCourseSchema>;

export const updateCourseSchema = createCourseSchema.partial();
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;

/* ------------------------------------------------------------------ */
/* Enrollments                                                         */
/* ------------------------------------------------------------------ */

export const createEnrollmentSchema = z.object({
  studentId: z.number().int().positive(),
  courseId: z.number().int().positive(),
  semester: z
    .string()
    .min(1)
    .regex(/^(FALL|SPRING|SUMMER)-\d{4}$/, 'Semester must be e.g. FALL-2025'),
  schoolYear: z
    .string()
    .min(1)
    .regex(/^\d{4}-\d{4}$/, 'School year must be e.g. 2024-2025'),
  status: EnrollmentStatusEnum.default('ENROLLED'),
});
export type CreateEnrollmentInput = z.infer<typeof createEnrollmentSchema>;

export const updateEnrollmentSchema = createEnrollmentSchema.partial();
export type UpdateEnrollmentInput = z.infer<typeof updateEnrollmentSchema>;

/* ------------------------------------------------------------------ */
/* Grades                                                              */
/* ------------------------------------------------------------------ */

export const createGradeSchema = z.object({
  enrollmentId: z.number().int().positive(),
  midterm: z.number().min(0).max(100),
  final: z.number().min(0).max(100),
  assignment: z.number().min(0).max(100),
});
export type CreateGradeInput = z.infer<typeof createGradeSchema>;

export const updateGradeSchema = createGradeSchema.partial();
export type UpdateGradeInput = z.infer<typeof updateGradeSchema>;

/* ------------------------------------------------------------------ */
/* Query / pagination                                                  */
/* ------------------------------------------------------------------ */

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().optional(),
  sort: z.string().optional(), // e.g. "-createdAt" => desc, "name" => asc
  // open-ended filter object; modules validate their own filter keys
  filter: z.string().optional(),
});

export type PaginationParams = z.infer<typeof paginationSchema>;

/* Bulk delete */
export const bulkDeleteSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(500),
});
export type BulkDeleteInput = z.infer<typeof bulkDeleteSchema>;

/** Re-export for convenience */
export { LetterGradeEnum };
