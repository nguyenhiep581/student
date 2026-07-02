import { migrate } from 'drizzle-orm/libsql/migrator';
import { db } from './client.js';
import { logInfo, logError } from '../config/logger.js';

/**
 * Apply pending Drizzle migrations. Run with `pnpm db:migrate`.
 * For local file mode the DB is created on first run.
 */
async function run() {
  try {
    logInfo('⏳ Running migrations...');
    await migrate(db, { migrationsFolder: './drizzle' });
    logInfo('✅ Migrations applied successfully');
    process.exit(0);
  } catch (err) {
    logError('❌ Migration failed', err);
    process.exit(1);
  }
}

run();
