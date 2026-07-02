import { and, count, eq, isNull, like, or, asc, desc, type SQL } from 'drizzle-orm';
import { db } from '../database/client.js';
import { teachers, departments } from '../database/schema.js';

export interface TeacherQuery {
  page: number;
  limit: number;
  search?: string;
  sortColumn: string;
  sortDir: 'asc' | 'desc';
  departmentId?: number;
}

export const teacherRepository = {
  async findMany(query: TeacherQuery) {
    const conditions: SQL[] = [isNull(teachers.deletedAt)];
    if (query.search) {
      const term = `%${query.search}%`;
      const searchClause = or(
        like(teachers.firstName, term),
        like(teachers.lastName, term),
        like(teachers.email, term),
        like(teachers.teacherCode, term),
      );
      if (searchClause) conditions.push(searchClause);
    }
    if (query.departmentId) conditions.push(eq(teachers.departmentId, query.departmentId));

    const where = and(...conditions);
    const [total] = await db.select({ value: count() }).from(teachers).where(where);

    const sortCol = this.sortColumn(query.sortColumn);
    const rows = await db
      .select({ teacher: teachers, departmentName: departments.name })
      .from(teachers)
      .leftJoin(departments, eq(teachers.departmentId, departments.id))
      .where(where)
      .orderBy(query.sortDir === 'asc' ? asc(sortCol) : desc(sortCol))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit);

    return { rows, total: total?.value ?? 0 };
  },

  sortColumn(column: string) {
    switch (column) {
      case 'firstName':
        return teachers.firstName;
      case 'lastName':
        return teachers.lastName;
      case 'email':
        return teachers.email;
      case 'teacherCode':
        return teachers.teacherCode;
      case 'createdAt':
        return teachers.createdAt;
      default:
        return teachers.id;
    }
  },

  async findById(id: number) {
    const [row] = await db
      .select({ teacher: teachers, departmentName: departments.name })
      .from(teachers)
      .leftJoin(departments, eq(teachers.departmentId, departments.id))
      .where(and(eq(teachers.id, id), isNull(teachers.deletedAt)))
      .limit(1);
    return row ?? null;
  },

  async findByCode(code: string) {
    const [row] = await db
      .select()
      .from(teachers)
      .where(and(eq(teachers.teacherCode, code), isNull(teachers.deletedAt)))
      .limit(1);
    return row ?? null;
  },

  async findByEmail(email: string) {
    const [row] = await db
      .select()
      .from(teachers)
      .where(and(eq(teachers.email, email), isNull(teachers.deletedAt)))
      .limit(1);
    return row ?? null;
  },

  async create(data: typeof teachers.$inferInsert) {
    const [row] = await db.insert(teachers).values(data).returning();
    return row;
  },

  async update(id: number, data: Partial<typeof teachers.$inferInsert>) {
    const [row] = await db
      .update(teachers)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(teachers.id, id))
      .returning();
    return row ?? null;
  },

  async softDelete(id: number) {
    const [row] = await db
      .update(teachers)
      .set({ deletedAt: new Date().toISOString() })
      .where(eq(teachers.id, id))
      .returning();
    return row ?? null;
  },

  async count() {
    const [row] = await db
      .select({ value: count() })
      .from(teachers)
      .where(isNull(teachers.deletedAt));
    return row?.value ?? 0;
  },
};
