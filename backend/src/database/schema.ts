import {
  sqliteTable,
  text,
  integer,
  real,
  primaryKey,
  index,
} from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

/**
 * Central Drizzle schema for all entities. Used by drizzle-kit for migrations
 * and by the repositories at runtime.
 */

/* ------------------------------------------------------------------ */
/* Timestamps & soft-delete helpers                                    */
/* ------------------------------------------------------------------ */
const timestamps = {
  createdAt: text('created_at')
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at')
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
};

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */
export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  role: text('role', { enum: ['ADMIN', 'TEACHER', 'STUDENT'] }).notNull(),
  firstName: text('first_name'),
  lastName: text('last_name'),
  avatarUrl: text('avatar_url'),
  refreshTokenHash: text('refresh_token_hash'),
  // Link a user to a student/teacher profile (optional).
  studentId: integer('student_id'),
  teacherId: integer('teacher_id'),
  ...timestamps,
});

/* ------------------------------------------------------------------ */
/* Departments                                                         */
/* ------------------------------------------------------------------ */
export const departments = sqliteTable('departments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  description: text('description').default(''),
  ...timestamps,
  deletedAt: text('deleted_at'),
});

/* ------------------------------------------------------------------ */
/* Students                                                            */
/* ------------------------------------------------------------------ */
export const students = sqliteTable(
  'students',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    studentCode: text('student_code').notNull().unique(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    gender: text('gender', { enum: ['MALE', 'FEMALE', 'OTHER'] }).notNull(),
    dateOfBirth: text('date_of_birth').notNull(),
    email: text('email').notNull().unique(),
    phone: text('phone'),
    address: text('address'),
    status: text('status', {
      enum: ['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED'],
    })
      .notNull()
      .default('ACTIVE'),
    departmentId: integer('department_id').notNull(),
    avatarUrl: text('avatar_url'),
    gpa: real('gpa').default(0),
    ...timestamps,
    deletedAt: text('deleted_at'),
  },
  (t) => ({
    departmentIdx: index('students_department_idx').on(t.departmentId),
    statusIdx: index('students_status_idx').on(t.status),
  }),
);

/* ------------------------------------------------------------------ */
/* Teachers                                                            */
/* ------------------------------------------------------------------ */
export const teachers = sqliteTable(
  'teachers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    teacherCode: text('teacher_code').notNull().unique(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    email: text('email').notNull().unique(),
    phone: text('phone'),
    departmentId: integer('department_id').notNull(),
    ...timestamps,
    deletedAt: text('deleted_at'),
  },
  (t) => ({
    departmentIdx: index('teachers_department_idx').on(t.departmentId),
  }),
);

/* ------------------------------------------------------------------ */
/* Courses                                                             */
/* ------------------------------------------------------------------ */
export const courses = sqliteTable(
  'courses',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseCode: text('course_code').notNull().unique(),
    name: text('name').notNull(),
    credit: real('credit').notNull().default(3),
    departmentId: integer('department_id').notNull(),
    teacherId: integer('teacher_id'),
    ...timestamps,
    deletedAt: text('deleted_at'),
  },
  (t) => ({
    departmentIdx: index('courses_department_idx').on(t.departmentId),
    teacherIdx: index('courses_teacher_idx').on(t.teacherId),
  }),
);

/* ------------------------------------------------------------------ */
/* Enrollments                                                         */
/* ------------------------------------------------------------------ */
export const enrollments = sqliteTable(
  'enrollments',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    studentId: integer('student_id').notNull(),
    courseId: integer('course_id').notNull(),
    semester: text('semester').notNull(),
    schoolYear: text('school_year').notNull(),
    status: text('status', {
      enum: ['ENROLLED', 'COMPLETED', 'DROPPED', 'TRANSFERRED'],
    })
      .notNull()
      .default('ENROLLED'),
    ...timestamps,
    deletedAt: text('deleted_at'),
  },
  (t) => ({
    studentIdx: index('enrollments_student_idx').on(t.studentId),
    courseIdx: index('enrollments_course_idx').on(t.courseId),
    uniq: index('enrollments_unique_idx').on(
      t.studentId,
      t.courseId,
      t.semester,
      t.schoolYear,
    ),
  }),
);

/* ------------------------------------------------------------------ */
/* Grades (1:1 with enrollment)                                        */
/* ------------------------------------------------------------------ */
export const grades = sqliteTable(
  'grades',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    enrollmentId: integer('enrollment_id')
      .notNull()
      .unique(),
    midterm: real('midterm').notNull().default(0),
    final: real('final').notNull().default(0),
    assignment: real('assignment').notNull().default(0),
    average: real('average').notNull().default(0),
    letterGrade: text('letter_grade', {
      enum: ['A', 'B', 'C', 'D', 'F'],
    })
      .notNull()
      .default('F'),
    ...timestamps,
  },
  (t) => ({
    enrollmentIdx: index('grades_enrollment_idx').on(t.enrollmentId),
  }),
);

/* ------------------------------------------------------------------ */
/* Audit log                                                           */
/* ------------------------------------------------------------------ */
export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id'),
    action: text('action', {
      enum: ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'IMPORT', 'EXPORT', 'BULK_DELETE'],
    }).notNull(),
    entity: text('entity').notNull(),
    entityId: integer('entity_id'),
    description: text('description'),
    meta: text('meta', { mode: 'json' }),
    ip: text('ip'),
    ...timestamps,
  },
  (t) => ({
    userIdx: index('audit_user_idx').on(t.userId),
    entityIdx: index('audit_entity_idx').on(t.entity),
  }),
);

export type DbUser = typeof users.$inferSelect;
export type DbStudent = typeof students.$inferSelect;
export type DbTeacher = typeof teachers.$inferSelect;
export type DbDepartment = typeof departments.$inferSelect;
export type DbCourse = typeof courses.$inferSelect;
export type DbEnrollment = typeof enrollments.$inferSelect;
export type DbGrade = typeof grades.$inferSelect;
export type DbAuditLog = typeof auditLogs.$inferSelect;
