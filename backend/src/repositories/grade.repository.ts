import { and, count, eq } from 'drizzle-orm';
import { db } from '../database/client.js';
import { grades, enrollments, courses, students } from '../database/schema.js';

export interface GradeQuery {
  page: number;
  limit: number;
  studentId?: number;
  courseId?: number;
}

export const gradeRepository = {
  async findMany(query: GradeQuery) {
    let where = and(eq(enrollments.id, grades.enrollmentId));
    if (query.studentId) {
      where = and(where, eq(enrollments.studentId, query.studentId))!;
    }
    if (query.courseId) {
      where = and(where, eq(enrollments.courseId, query.courseId))!;
    }

    const [total] = await db
      .select({ value: count() })
      .from(grades)
      .innerJoin(enrollments, eq(grades.enrollmentId, enrollments.id))
      .where(where);

    const rows = await db
      .select({
        grade: grades,
        enrollmentId: enrollments.id,
        studentId: enrollments.studentId,
        studentCode: students.studentCode,
        studentName: students.firstName,
        studentLastName: students.lastName,
        courseId: enrollments.courseId,
        courseCode: courses.courseCode,
        courseName: courses.name,
        credit: courses.credit,
        semester: enrollments.semester,
        schoolYear: enrollments.schoolYear,
      })
      .from(grades)
      .innerJoin(enrollments, eq(grades.enrollmentId, enrollments.id))
      .leftJoin(students, eq(enrollments.studentId, students.id))
      .leftJoin(courses, eq(enrollments.courseId, courses.id))
      .where(where)
      .orderBy(grades.id)
      .limit(query.limit)
      .offset((query.page - 1) * query.limit);

    return { rows, total: total?.value ?? 0 };
  },

  async findById(id: number) {
    const [row] = await db.select().from(grades).where(eq(grades.id, id)).limit(1);
    return row ?? null;
  },

  async findByEnrollment(enrollmentId: number) {
    const [row] = await db
      .select()
      .from(grades)
      .where(eq(grades.enrollmentId, enrollmentId))
      .limit(1);
    return row ?? null;
  },

  async create(data: typeof grades.$inferInsert) {
    const [row] = await db.insert(grades).values(data).returning();
    return row;
  },

  async update(id: number, data: Partial<typeof grades.$inferInsert>) {
    const [row] = await db
      .update(grades)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(grades.id, id))
      .returning();
    return row ?? null;
  },

  /** All graded rows for a student (with course credit), for GPA computation. */
  async gradedRowsForStudent(studentId: number) {
    return db
      .select({
        letter: grades.letterGrade,
        credit: courses.credit,
      })
      .from(grades)
      .innerJoin(enrollments, eq(grades.enrollmentId, enrollments.id))
      .innerJoin(courses, eq(enrollments.courseId, courses.id))
      .where(eq(enrollments.studentId, studentId));
  },

  async delete(id: number) {
    await db.delete(grades).where(eq(grades.id, id));
  },
};
