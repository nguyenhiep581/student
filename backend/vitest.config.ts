import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.ts'],
    setupFiles: ['./tests/setup.ts'],
    testTimeout: 15000,
    // Each test file runs in its own fork (a fresh module registry + fresh
    // libSQL client). setup.ts deletes the SQLite file so every file starts
    // from a clean schema. Files run sequentially (fileParallelism:false) so
    // the shared SQLite file is never accessed by two forks at once.
    fileParallelism: false,
    pool: 'forks',
    isolate: true,
  },
});
