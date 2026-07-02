import { describe, it, expect, beforeAll } from 'vitest';
import supertest from 'supertest';
import type { Application } from 'express';
import { buildApp, resetTestDatabase } from './helpers.js';

let app: Application;

beforeAll(async () => {
  await resetTestDatabase();
  app = buildApp();
});

describe('auth endpoints', () => {
  it('registers a new user', async () => {
    const res = await supertest(app)
      .post('/api/auth/register')
      .send({
        email: 'auth-test@example.com',
        password: 'Password123',
        role: 'ADMIN',
        firstName: 'Auth',
        lastName: 'Test',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.tokens.accessToken).toBeTruthy();
    expect(res.body.data.user.email).toBe('auth-test@example.com');
  });

  it('rejects duplicate registration', async () => {
    const res = await supertest(app)
      .post('/api/auth/register')
      .send({
        email: 'auth-test@example.com',
        password: 'Password123',
        role: 'ADMIN',
        firstName: 'Dup',
        lastName: 'User',
      });

    expect(res.status).toBe(409);
  });

  it('logs in with valid credentials and returns tokens', async () => {
    const res = await supertest(app)
      .post('/api/auth/login')
      .send({ email: 'auth-test@example.com', password: 'Password123' });

    expect(res.status).toBe(200);
    expect(res.body.data.tokens.accessToken).toBeTruthy();
    expect(res.body.data.tokens.refreshToken).toBeTruthy();
  });

  it('rejects wrong password', async () => {
    const res = await supertest(app)
      .post('/api/auth/login')
      .send({ email: 'auth-test@example.com', password: 'wrong' });

    expect(res.status).toBe(401);
  });

  it('requires authentication for /me', async () => {
    const res = await supertest(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns the current user when authenticated', async () => {
    const login = await supertest(app)
      .post('/api/auth/login')
      .send({ email: 'auth-test@example.com', password: 'Password123' });

    const res = await supertest(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.data.tokens.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('auth-test@example.com');
  });

  it('refreshes tokens with a valid refresh token', async () => {
    const login = await supertest(app)
      .post('/api/auth/login')
      .send({ email: 'auth-test@example.com', password: 'Password123' });

    const res = await supertest(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: login.body.data.tokens.refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.data.tokens.accessToken).toBeTruthy();
  });

  it('validates the login payload', async () => {
    const res = await supertest(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: '' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
