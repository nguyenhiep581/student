import 'express';

/** Augment Express Request with the authenticated user payload. */
declare module 'express' {
  interface Request {
    user?: {
      id: number;
      email: string;
      role: 'ADMIN' | 'TEACHER' | 'STUDENT';
      firstName?: string;
      lastName?: string;
    };
  }
}

export {};
