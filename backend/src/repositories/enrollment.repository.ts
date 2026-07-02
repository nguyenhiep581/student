import { and, count, eq, isNull, like, or, asc, desc, type SQL } from 'drizzle-orm';
import { db } from '../database/client.js';
import { enrollments, students, courses, grades } from '../database/schema.js';

export interface EnrollmentQuery {
  page: number;
  limit: number;
  search?: string;
  sortColumn: string;
  sortDir: 'asc' | 'desc';
  studentId?: number;
  courseId?: number;
  status?: string;
  semester?: string;
  schoolYear?: string;
}

export const enrollmentRepository = {
  async findMany(query: EnrollmentQuery) {
    const conditions: SQL[] = [isNull(enrollments.deletedAt)];
    if (query.studentId) conditions.push(eq(enrollments.studentId, query.studentId));
    if (query.courseId) conditions.push(eq(enrollments.courseId, query.courseId));
    if (query.status) conditions.push(eq(enrollments.status, query.status as never));
    if (query.semester) conditions.push(eq(enrollments.semester, query.semester));
    if (query.schoolYear) conditions.push(eq(enrollments.schoolYear, query.schoolYear));

    const where = and(...conditions);
    const [total] = await db.select({ value: count() }).from(enrollments).where(where);

    const sortCol = this.sortColumn(query.sortColumn);
    const rows = await db
      .select({
        enrollment: enrollments,
        studentCode: students.studentCode,
        studentName: students.firstName,
        studentLastName: students.lastName,
        studentEmail: students.email,
        courseCode: courses.courseCode,
        courseName: courses.name,
        credit: courses.credit,
        gradeAverage: grades.average,
        gradeLetter: grades.letterGrade,
      })
      .from(enrollments)
      .leftJoin(students, eq(enrollments.studentId, students.id))
      .leftJoin(courses, eq(enrollments.courseId, courses.id))
      .leftJoin(grades, eq(enrollments.id, grades.enrollmentId))
      .where(where)
      .orderBy(query.sortDir === 'asc' ? asc(sortCol) : desc(sortCol))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit);

    return { rows, total: total?.value ?? 0 };
  },

  sortColumn(column: string) {
    switch (column) {
      case 'semester':
        return enrollments.semester;
      case 'schoolYear':
        return enrollments.schoolYear;
      case 'status':
        return enrollments.status;
      case 'createdAt':
        return enrollments.createdAt;
      default:
        return enrollments.id;
    }
  },

  async findById(id: number) {
    const [row] = await db
      .select()
      .from(enrollments)
      .where(and(eq(enrollments.id, id), isNull(enrollments.deletedAt)))
      .limit(1);
    return row ?? null;
  },

  /** Find an active enrollment for a student in a course/term. */
  async findActive(studentId: number, courseId: number, semester: string, schoolYear: string) {
    const [row] = await db
      .select()
      .from(enrollments)
      .where(
        and(
          eq(enrollments.studentId, studentId),
          eq(enrollments.courseId, courseId),
          eq(enrollments.semester, semester),
          eq(enrollments.schoolYear, schoolYear),
          isNull(enrollments.deletedAt),
        ),
      )
      .limit(1);
    return row ?? null;
  },

  async create(data: typeof enrollments.$inferInsert) {
    const [row] = await db.insert(enrollments).values(data).returning();
    return row;
  },

  async update(id: number, data: Partial<typeof enrollments.$inferInsert>) {
    const [row] = await db
      .update(enrollments)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(enrollments.id, id))
      .returning();
    return row ?? null;
  },

  async softDelete(id: number) {
    const [row] = await db
      .update(enrollments)
      .set({ deletedAt: new Date().toISOString() })
      .where(eq(enrollments.id, id))
      .returning();
    return row ?? null;
  },

  async count() {
    const [row] = await db
      .select({ value: count() })
      .from(enrollments)
      .where(isNull(enrollments.deletedAt));
    return row?.value ?? 0;
  },

  /** Lightweight list of enrollments for a student (used in detail page). */
  async listByStudent(studentId: number) {
    return db
      .select({
        enrollment: enrollments,
        courseCode: courses.courseCode,
        courseName: courses.name,
        credit: courses.credit,
        gradeAverage: grades.average,
        gradeLetter: grades.letterGrade,
      })
      .from(enrollments)
      .leftJoin(courses, eq(enrollments.courseId, courses.id))
      .leftJoin(grades, eq(enrollments.id, grades.enrollmentId))
      .where(and(eq(enrollments.studentId, studentId), isNull(enrollments.deletedAt)));
  },

  /** List enrollments for a course with student info (used by course page). */
  async listByCourse(courseId: number, opts: { search?: string; limit: number; offset: number }) {
    const conditions: SQL[] = [
      eq(enrollments.courseId, courseId),
      isNull(enrollments.deletedAt),
    ];
    if (opts.search) {
      const term = `%${opts.search}%`;
      const searchClause = or(
        like(students.firstName, term),
        like(students.lastName, term),
        like(students.studentCode, term),
        like(students.email, term),
      );
      if (searchClause) conditions.push(searchClause);
    }
    const where = and(...conditions);
    const [total] = await db.select({ value: count() }).from(enrollments).innerJoin(students, eq(enrollments.studentId, students.id)).where(where);

    const rows = await db
      .select({
        id: enrollments.id,
        studentId: students.id,
        studentCode: students.studentCode,
        firstName: students.firstName,
        lastName: students.lastName,
        email: students.email,
        status: enrollments.status,
        semester: enrollments.semester,
        schoolYear: enrollments.schoolYear,
        gradeAverage: grades.average,
        gradeLetter: grades.letterGrade,
      })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.studentId, students.id))
      .leftJoin(grades, eq(enrollments.id, grades.enrollmentId))
      .where(where)
      .orderBy(enrollments.id)
      .limit(opts.limit)
      .offset(opts.offset);

    return { rows, total: total?.value ?? 0 };
  },
};
