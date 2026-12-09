/**
 * Structured JSON logging (spec §26.5).
 *
 * A thin wrapper over pino. Production code logs through this module so
 * every line is JSON with a timestamp, level and context, and so that
 * secrets are never logged: callers must pass structured fields, never
 * raw request bodies, tokens or passwords.
 */
import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  redact: {
    paths: ['password', 'passwordHash', 'token', 'accessToken', 'refreshToken', 'authorization'],
    censor: '[REDACTED]',
  },
});

export function childLogger(context: string): pino.Logger {
  return logger.child({ context });
}
