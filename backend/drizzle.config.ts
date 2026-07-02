import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

const url = process.env.TURSO_DATABASE_URL || 'file:./data/app.sqlite';
const authToken = process.env.TURSO_AUTH_TOKEN; // undefined for local file mode

export default defineConfig({
  schema: './src/database/schema.ts',
  out: './drizzle',
  dialect: 'turso',
  dbCredentials: {
    url,
    authToken,
  },
  verbose: true,
  strict: true,
});
