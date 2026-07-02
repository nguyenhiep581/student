import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export function comparePassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/** Hash a refresh token before storing so DB leaks don't expose live tokens. */
export function hashToken(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export function verifyToken(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
