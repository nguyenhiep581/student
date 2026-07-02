import { and, count, desc, eq, gte, isNull, sql } from 'drizzle-orm';
import { db } from '../database/client.js';
import {
  students,
  teachers,
  courses,
  departments,
  enrollments,
  grades,
  auditLogs,
} from '../database/schema.js';

async function latestStudents(limit = 5) {
  return db
    .select({
      id: students.id,
      studentCode: students.studentCode,
      firstName: students.firstName,
      lastName: students.lastName,
      email: students.email,
      status: students.status,
      createdAt: students.createdAt,
    })
    .from(students)
    .where(isNull(students.deletedAt))
    .orderBy(desc(students.createdAt))
    .limit(limit);
}

export const dashboardService = {
  async stats() {
    const [s] = await db.select({ value: count() }).from(students).where(isNull(students.deletedAt));
    const [t] = await db.select({ value: count() }).from(teachers).where(isNull(teachers.deletedAt));
    const [c] = await db.select({ value: count() }).from(courses).where(isNull(courses.deletedAt));
    const [d] = await db.select({ value: count() }).from(departments).where(isNull(departments.deletedAt));
    const [e] = await db.select({ value: count() }).from(enrollments).where(isNull(enrollments.deletedAt));

    return {
      totalStudents: s?.value ?? 0,
      totalTeachers: t?.value ?? 0,
      totalCourses: c?.value ?? 0,
      totalDepartments: d?.value ?? 0,
      totalEnrollments: e?.value ?? 0,
      latestStudents: await latestStudents(),
    };
  },

  async charts() {
    // Students by department
    const byDept = await db
      .select({ name: departments.name, count: count() })
      .from(students)
      .innerJoin(departments, eq(students.departmentId, departments.id))
      .where(isNull(students.deletedAt))
      .groupBy(departments.name);

    // Enrollment trend: count enrollments per (schoolYear, semester)
    const trend = await db
      .select({
        label: sql<string>`${enrollments.schoolYear} || ' ' || ${enrollments.semester}`,
        count: count(),
      })
      .from(enrollments)
      .where(isNull(enrollments.deletedAt))
      .groupBy(enrollments.schoolYear, enrollments.semester)
      .orderBy(enrollments.schoolYear, enrollments.semester);

    // GPA distribution: count students within GPA buckets
    const buckets = [
      { label: '3.5 - 4.0', min: 3.5, max: 4.01 },
      { label: '3.0 - 3.49', min: 3.0, max: 3.5 },
      { label: '2.0 - 2.99', min: 2.0, max: 3.0 },
      { label: '1.0 - 1.99', min: 1.0, max: 2.0 },
      { label: '0 - 0.99', min: 0, max: 1.0 },
    ];

    const distribution: Array<{ label: string; count: number }> = [];
    for (const b of buckets) {
      const [row] = await db
        .select({ value: count() })
        .from(students)
        .where(
          and(
            isNull(students.deletedAt),
            gte(students.gpa, b.min),
            sql`${students.gpa} < ${b.max}`,
          ),
        );
      distribution.push({ label: b.label, count: row?.value ?? 0 });
    }

    // Average grade
    const [avg] = await db
      .select({ value: sql<number>`COALESCE(AVG(${grades.average}), 0)` })
      .from(grades);

    return {
      studentsByDepartment: byDept.map((r) => ({ name: r.name, count: r.count })),
      enrollmentTrend: trend.map((r) => ({ name: r.label, count: r.count })),
      gpaDistribution: distribution,
      averageGrade: Math.round((Number(avg?.value ?? 0) * 100) / 100),
    };
  },

  async activities(limit = 10) {
    return db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        entity: auditLogs.entity,
        entityId: auditLogs.entityId,
        description: auditLogs.description,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.id))
      .limit(limit);
  },
};
