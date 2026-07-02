import { and, count, eq, isNull, like, or, inArray, asc, desc, sql, type SQL } from 'drizzle-orm';
import { db } from '../database/client.js';
import { students, departments } from '../database/schema.js';

export interface StudentQuery {
  page: number;
  limit: number;
  search?: string;
  sortColumn: string;
  sortDir: 'asc' | 'desc';
  status?: string;
  gender?: string;
  departmentId?: number;
  includeDeleted?: boolean;
}

export const studentRepository = {
  buildWhere(query: StudentQuery): SQL {
    const conditions: SQL[] = [];
    if (!query.includeDeleted) conditions.push(isNull(students.deletedAt));

    if (query.search) {
      const term = `%${query.search}%`;
      const searchClause = or(
        like(students.firstName, term),
        like(students.lastName, term),
        like(students.email, term),
        like(students.studentCode, term),
        like(students.phone, term),
      );
      if (searchClause) conditions.push(searchClause);
    }
    if (query.status) conditions.push(eq(students.status, query.status as never));
    if (query.gender) conditions.push(eq(students.gender, query.gender as never));
    if (query.departmentId) conditions.push(eq(students.departmentId, query.departmentId));
    return and(...conditions) ?? sql`1=1`;
  },

  async findMany(query: StudentQuery) {
    const where = this.buildWhere(query);
    const [total] = await db.select({ value: count() }).from(students).where(where);

    const sortCol = this.sortColumn(query.sortColumn);
    const rows = await db
      .select({
        student: students,
        departmentName: departments.name,
      })
      .from(students)
      .leftJoin(departments, eq(students.departmentId, departments.id))
      .where(where)
      .orderBy(query.sortDir === 'asc' ? asc(sortCol) : desc(sortCol))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit);

    return { rows, total: total?.value ?? 0 };
  },

  sortColumn(column: string) {
    switch (column) {
      case 'firstName':
        return students.firstName;
      case 'lastName':
        return students.lastName;
      case 'email':
        return students.email;
      case 'studentCode':
        return students.studentCode;
      case 'status':
        return students.status;
      case 'gpa':
        return students.gpa;
      case 'createdAt':
        return students.createdAt;
      default:
        return students.id;
    }
  },

  async findById(id: number) {
    const [row] = await db
      .select({
        student: students,
        departmentName: departments.name,
        departmentDescription: departments.description,
      })
      .from(students)
      .leftJoin(departments, eq(students.departmentId, departments.id))
      .where(and(eq(students.id, id), isNull(students.deletedAt)))
      .limit(1);
    return row ?? null;
  },

  async findByCode(code: string) {
    const [row] = await db
      .select()
      .from(students)
      .where(and(eq(students.studentCode, code), isNull(students.deletedAt)))
      .limit(1);
    return row ?? null;
  },

  async findByEmail(email: string) {
    const [row] = await db
      .select()
      .from(students)
      .where(and(eq(students.email, email), isNull(students.deletedAt)))
      .limit(1);
    return row ?? null;
  },

  async create(data: typeof students.$inferInsert) {
    const [row] = await db.insert(students).values(data).returning();
    return row;
  },

  async update(id: number, data: Partial<typeof students.$inferInsert>) {
    const [row] = await db
      .update(students)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(students.id, id))
      .returning();
    return row ?? null;
  },

  async softDelete(id: number) {
    const [row] = await db
      .update(students)
      .set({ deletedAt: new Date().toISOString() })
      .where(eq(students.id, id))
      .returning();
    return row ?? null;
  },

  async restore(id: number) {
    const [row] = await db
      .update(students)
      .set({ deletedAt: null })
      .where(eq(students.id, id))
      .returning();
    return row ?? null;
  },

  async bulkSoftDelete(ids: number[]) {
    const rows = await db
      .update(students)
      .set({ deletedAt: new Date().toISOString() })
      .where(inArray(students.id, ids))
      .returning({ id: students.id });
    return rows.map((r) => r.id);
  },

  async count() {
    const [row] = await db
      .select({ value: count() })
      .from(students)
      .where(isNull(students.deletedAt));
    return row?.value ?? 0;
  },

  /** Update cached GPA when grades change. */
  async updateGpa(id: number, gpa: number) {
    await db.update(students).set({ gpa }).where(eq(students.id, id));
  },
};
