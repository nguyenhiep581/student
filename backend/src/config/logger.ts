import morgan, { type StreamOptions } from 'morgan';
import { createStream as createRotatingStream } from 'rotating-file-stream';
import path from 'node:path';
import { env } from './env.js';

/** Application logger. Uses console in dev/test; structured to files in prod. */
const logDir = path.resolve('logs');
const accessStream = createRotatingStream('access.log', {
  path: logDir,
  size: '10M',
  interval: '1d',
  compress: 'gzip',
});
const errorStream = createRotatingStream('error.log', {
  path: logDir,
  size: '10M',
  interval: '1d',
  compress: 'gzip',
});

const stream: StreamOptions = {
  write: (message) => accessStream.write(message),
};

export const httpLogger = morgan(
  env.isDev ? 'dev' : 'combined',
  env.isProd ? { stream } : { stream },
);

export function logError(message: string, meta?: unknown) {
  const line = JSON.stringify({ time: new Date().toISOString(), message, meta }) + '\n';
  // Always surface errors to console for visibility.
  // eslint-disable-next-line no-console
  console.error(line.trimEnd());
  if (env.isProd) errorStream.write(line);
}

export function logInfo(message: string, meta?: unknown) {
  if (env.isProd) {
    accessStream.write(JSON.stringify({ time: new Date().toISOString(), level: 'info', message, meta }) + '\n');
  } else {
    // eslint-disable-next-line no-console
    console.log(message, meta ?? '');
  }
}
