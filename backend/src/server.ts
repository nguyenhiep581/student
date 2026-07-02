import { createApp } from './app.js';
import { env } from './config/env.js';
import { logInfo } from './config/logger.js';

const app = createApp();

const server = app.listen(env.PORT, () => {
  logInfo(`🚀 Backend ready: http://localhost:${env.PORT}`);
  logInfo(`📚 Swagger docs:  http://localhost:${env.PORT}/api/docs`);
  logInfo(`🏥 Health check:  http://localhost:${env.PORT}/api/health`);
});

/** Graceful shutdown. */
function shutdown(signal: string) {
  logInfo(`\n${signal} received, closing server...`);
  server.close(() => {
    logInfo('✅ Server closed');
    process.exit(0);
  });
  // Force exit after 10s if graceful close hangs.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

export { app, server };
