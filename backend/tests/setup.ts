import { config } from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

// Load test env (defaults to a separate SQLite file so dev data is untouched).
config({ path: '.env.test' });

// Ensure we use a test database + test secrets.
process.env.NODE_ENV = 'test';
process.env.TURSO_DATABASE_URL = process.env.TURSO_DATABASE_URL || 'file:./data/test.sqlite';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-access-secret-1234567';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-1234567';
process.env.CLIENT_URL = 'http://localhost:5173';

// Each test file runs in its own fork. Delete the SQLite file at fork start so
// every file begins from a clean schema (handles stale schema from prior
// migration runs).
if (process.env.TURSO_DATABASE_URL.startsWith('file:')) {
  const filePath = process.env.TURSO_DATABASE_URL.replace(/^file:/, '');
  const abs = path.resolve(filePath);
  for (const candidate of [abs, abs + '-wal', abs + '-shm', abs + '-journal']) {
    if (fs.existsSync(candidate)) {
      try {
        fs.rmSync(candidate);
      } catch {
        /* ignore */
      }
    }
  }
}
