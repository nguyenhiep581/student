import { migrate } from 'drizzle-orm/libsql/migrator';
import { createApp } from '../src/app.js';
import { db } from '../src/database/client.js';
import type { Application } from 'express';

/**
 * Reset the test database. Guarded by a module flag so that if a test file's
 * `beforeAll` runs more than once in a process (e.g. when vitest batches
 * setup hooks with isolation disabled), we don't wipe tables mid-suite.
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

/** Register + login as admin, returning the access token. */
export async function adminToken(app: Application): Promise<string> {
  const supertest = (await import('supertest')).default;
  await supertest(app)
    .post('/api/auth/register')
    .send({
      email: 'admin-test@example.com',
      password: 'Admin@123',
      role: 'ADMIN',
      firstName: 'Admin',
      lastName: 'Test',
    })
    .ok(() => true);

  const res = await supertest(app)
    .post('/api/auth/login')
    .send({ email: 'admin-test@example.com', password: 'Admin@123' });

  return res.body.data.tokens.accessToken as string;
}

export async function authHeaders(app: Application) {
  const token = await adminToken(app);
  return { Authorization: `Bearer ${token}` };
}
