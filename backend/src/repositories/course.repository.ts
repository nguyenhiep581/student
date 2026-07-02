import { and, count, eq, isNull, like, or, asc, desc, type SQL } from 'drizzle-orm';
import { db } from '../database/client.js';
import { courses, departments, teachers } from '../database/schema.js';

export interface CourseQuery {
  page: number;
  limit: number;
  search?: string;
  sortColumn: string;
  sortDir: 'asc' | 'desc';
  departmentId?: number;
  teacherId?: number;
}

export const courseRepository = {
  async findMany(query: CourseQuery) {
    const conditions: SQL[] = [isNull(courses.deletedAt)];
    if (query.search) {
      const term = `%${query.search}%`;
      const searchClause = or(like(courses.name, term), like(courses.courseCode, term));
      if (searchClause) conditions.push(searchClause);
    }
    if (query.departmentId) conditions.push(eq(courses.departmentId, query.departmentId));
    if (query.teacherId) conditions.push(eq(courses.teacherId, query.teacherId));

    const where = and(...conditions);
    const [total] = await db.select({ value: count() }).from(courses).where(where);

    const sortCol = this.sortColumn(query.sortColumn);
    const rows = await db
      .select({
        course: courses,
        departmentName: departments.name,
        teacherFirstName: teachers.firstName,
        teacherLastName: teachers.lastName,
      })
      .from(courses)
      .leftJoin(departments, eq(courses.departmentId, departments.id))
      .leftJoin(teachers, eq(courses.teacherId, teachers.id))
      .where(where)
      .orderBy(query.sortDir === 'asc' ? asc(sortCol) : desc(sortCol))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit);

    return { rows, total: total?.value ?? 0 };
  },

  sortColumn(column: string) {
    switch (column) {
      case 'name':
        return courses.name;
      case 'courseCode':
        return courses.courseCode;
      case 'credit':
        return courses.credit;
      case 'createdAt':
        return courses.createdAt;
      default:
        return courses.id;
    }
  },

  async findById(id: number) {
    const [row] = await db
      .select({
        course: courses,
        departmentName: departments.name,
        teacherFirstName: teachers.firstName,
        teacherLastName: teachers.lastName,
        teacherEmail: teachers.email,
      })
      .from(courses)
      .leftJoin(departments, eq(courses.departmentId, departments.id))
      .leftJoin(teachers, eq(courses.teacherId, teachers.id))
      .where(and(eq(courses.id, id), isNull(courses.deletedAt)))
      .limit(1);
    return row ?? null;
  },

  async findByCode(code: string) {
    const [row] = await db
      .select()
      .from(courses)
      .where(and(eq(courses.courseCode, code), isNull(courses.deletedAt)))
      .limit(1);
    return row ?? null;
  },

  async create(data: typeof courses.$inferInsert) {
    const [row] = await db.insert(courses).values(data).returning();
    return row;
  },

  async update(id: number, data: Partial<typeof courses.$inferInsert>) {
    const [row] = await db
      .update(courses)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(courses.id, id))
      .returning();
    return row ?? null;
  },

  async softDelete(id: number) {
    const [row] = await db
      .update(courses)
      .set({ deletedAt: new Date().toISOString() })
      .where(eq(courses.id, id))
      .returning();
    return row ?? null;
  },

  async count() {
    const [row] = await db
      .select({ value: count() })
      .from(courses)
      .where(isNull(courses.deletedAt));
    return row?.value ?? 0;
  },
};
