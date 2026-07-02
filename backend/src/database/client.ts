import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { env } from '../config/env.js';
import * as schema from './schema.js';
import fs from 'node:fs';
import path from 'node:path';

/** Ensure the SQLite data directory exists when using a local file. */
function ensureDataDir() {
  if (env.TURSO_DATABASE_URL.startsWith('file:')) {
    const filePath = env.TURSO_DATABASE_URL.replace(/^file:/, '');
    const dir = path.dirname(path.resolve(filePath));
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }
}

ensureDataDir();

/** Raw libSQL client (used directly by migrate runner). */
export const client = createClient({
  url: env.TURSO_DATABASE_URL,
  authToken: env.TURSO_AUTH_TOKEN,
});

/** Drizzle ORM instance shared by all repositories. */
export const db = drizzle(client, { schema });

export type Database = typeof db;
export { schema };
