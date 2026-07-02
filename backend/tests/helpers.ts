import { migrate } from 'drizzle-orm/libsql/migrator';
import { createApp } from '../src/app.js';
import { db } from '../src/database/client.js';
import type { Application } from 'express';

/**
 * Reset the test database. Guarded by a module flag so that if a test file's
 * `beforeAll` runs more than once in a process, we don't wipe tables mid-suite.
 */
let migrated = false;

export async function resetTestDatabase() {
  if (migrated) return;
  migrated = true;

  const { client } = await import('../src/database/client.js');
  const tables = [
    'audit_logs',
    'grades',
    'enrollments',
    'courses',
    'teachers',
    'students',
    'departments',
    'users',
  ];
  for (const t of tables) {
    await client.execute(`DROP TABLE IF EXISTS ${t}`);
  }
  await migrate(db, { migrationsFolder: './drizzle' });
}

/** Build a fresh app instance for a test. */
export function buildApp(): Application {
  return createApp();
}

/** Register + login as a given role, returning the access token + user. */
export async function loginAs(
  app: Application,
  email: string,
  role: 'ADMIN' | 'TEACHER' | 'STUDENT' = 'ADMIN',
): Promise<{ token: string; userId: number }> {
  const supertest = (await import('supertest')).default;
  await supertest(app)
    .post('/api/auth/register')
    .send({
      email,
      password: 'Admin@123',
      role,
      firstName: 'Test',
      lastName: role.charAt(0) + role.slice(1).toLowerCase(),
    })
    .ok(() => true);

  const res = await supertest(app)
    .post('/api/auth/login')
    .send({ email, password: 'Admin@123' });

  return {
    token: res.body.data.tokens.accessToken as string,
    userId: res.body.data.user.id as number,
  };
}

/** Register + login as admin, returning Authorization headers. */
export async function authHeaders(app: Application) {
  const { token } = await loginAs(app, 'admin-test@example.com', 'ADMIN');
  return { Authorization: `Bearer ${token}` };
}

export interface SeededChain {
  department: { id: number; name: string };
  department2: { id: number; name: string };
  student: { id: number };
  teacher: { id: number };
  course: { id: number; credit: number };
  course2: { id: number; credit: number };
}

/**
 * Seed a complete related-data chain (dept → student/teacher → course) so
 * dependent modules (enrollments, grades) have valid foreign keys. Uses the
 * API with admin auth so it exercises the real request path.
 */
export async function seedChain(app: Application): Promise<SeededChain> {
  const supertest = (await import('supertest')).default;
  const headers = await authHeaders(app);

  const post = (url: string, body: unknown) =>
    supertest(app).post(url).set(headers).send(body);

  // Two departments.
  const d1 = await post('/api/departments', { name: 'Engineering', description: 'eng' });
  const d2 = await post('/api/departments', { name: 'Sciences', description: 'sci' });

  // Student in dept 1.
  const student = await post('/api/students', {
    studentCode: 'S-CHAIN-1',
    firstName: 'Chain',
    lastName: 'Student',
    gender: 'MALE',
    dateOfBirth: '2002-01-01',
    email: 'chain.student@test.edu',
    status: 'ACTIVE',
    departmentId: d1.body.data.id,
  });

  // Teacher in dept 1.
  const teacher = await post('/api/teachers', {
    teacherCode: 'T-CHAIN-1',
    firstName: 'Chain',
    lastName: 'Teacher',
    email: 'chain.teacher@test.edu',
    departmentId: d1.body.data.id,
  });

  // Two courses in dept 1, one assigned to the teacher.
  const course = await post('/api/courses', {
    courseCode: 'CHAIN-101',
    name: 'Intro to Testing',
    credit: 3,
    departmentId: d1.body.data.id,
    teacherId: teacher.body.data.id,
  });
  const course2 = await post('/api/courses', {
    courseCode: 'CHAIN-102',
    name: 'Advanced Testing',
    credit: 4,
    departmentId: d1.body.data.id,
  });

  return {
    department: { id: d1.body.data.id, name: 'Engineering' },
    department2: { id: d2.body.data.id, name: 'Sciences' },
    student: { id: student.body.data.id },
    teacher: { id: teacher.body.data.id },
    course: { id: course.body.data.id, credit: 3 },
    course2: { id: course2.body.data.id, credit: 4 },
  };
}
