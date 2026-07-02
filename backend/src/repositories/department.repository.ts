import { and, count, eq, isNull, like, or, asc, desc, type SQL } from 'drizzle-orm';
import { db } from '../database/client.js';
import { departments } from '../database/schema.js';

export interface DepartmentQuery {
  page: number;
  limit: number;
  search?: string;
  sortColumn: string;
  sortDir: 'asc' | 'desc';
}

export const departmentRepository = {
  async findMany(query: DepartmentQuery) {
    const conditions: SQL[] = [isNull(departments.deletedAt)];

    if (query.search) {
      conditions.push(
        or(
          like(departments.name, `%${query.search}%`),
          like(departments.description, `%${query.search}%`),
        )!,
      );
    }

    const where = and(...conditions);

    const [total] = await db.select({ value: count() }).from(departments).where(where);

    const sortCol =
      query.sortColumn === 'name' ? departments.name : query.sortColumn === 'description' ? departments.description : departments.id;

    const rows = await db
      .select()
      .from(departments)
      .where(where)
      .orderBy(query.sortDir === 'asc' ? asc(sortCol) : desc(sortCol))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit);

    return { rows, total: total?.value ?? 0 };
  },

  async findById(id: number) {
    const [row] = await db
      .select()
      .from(departments)
      .where(and(eq(departments.id, id), isNull(departments.deletedAt)))
      .limit(1);
    return row ?? null;
  },

  async findByName(name: string) {
    const [row] = await db
      .select()
      .from(departments)
      .where(and(eq(departments.name, name), isNull(departments.deletedAt)))
      .limit(1);
    return row ?? null;
  },

  async create(data: { name: string; description?: string }) {
    const [row] = await db
      .insert(departments)
      .values({ name: data.name, description: data.description ?? '' })
      .returning();
    return row;
  },

  async update(id: number, data: Partial<{ name: string; description?: string }>) {
    const [row] = await db
      .update(departments)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(departments.id, id))
      .returning();
    return row ?? null;
  },

  /** Soft delete (bonus). */
  async softDelete(id: number) {
    const [row] = await db
      .update(departments)
      .set({ deletedAt: new Date().toISOString() })
      .where(eq(departments.id, id))
      .returning();
    return row ?? null;
  },

  /** Hard delete (used in tests / maintenance). */
  async hardDelete(id: number) {
    await db.delete(departments).where(eq(departments.id, id));
  },

  async count() {
    const [row] = await db
      .select({ value: count() })
      .from(departments)
      .where(isNull(departments.deletedAt));
    return row?.value ?? 0;
  },
};
