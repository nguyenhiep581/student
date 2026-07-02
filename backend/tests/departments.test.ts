import { describe, it, expect, beforeAll } from 'vitest';
import supertest from 'supertest';
import type { Application } from 'express';
import { buildApp, resetTestDatabase, authHeaders } from './helpers.js';

let app: Application;
let headers: Record<string, string>;

beforeAll(async () => {
  await resetTestDatabase();
  app = buildApp();
  headers = await authHeaders(app);
});

describe('departments endpoints', () => {
  it('creates a department', async () => {
    const res = await supertest(app)
      .post('/api/departments')
      .set(headers)
      .send({ name: 'Computer Science', description: 'CS dept' });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('Computer Science');
    expect(res.body.data.description).toBe('CS dept');
  });

  it('rejects duplicate department name', async () => {
    const res = await supertest(app)
      .post('/api/departments')
      .set(headers)
      .send({ name: 'Computer Science' });

    expect(res.status).toBe(409);
  });

  it('rejects invalid payload (missing name)', async () => {
    const res = await supertest(app)
      .post('/api/departments')
      .set(headers)
      .send({ description: 'no name' });

    expect(res.status).toBe(400);
  });

  it('lists departments with pagination', async () => {
    const res = await supertest(app).get('/api/departments?page=1&limit=10').set(headers);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination.totalItems).toBeGreaterThanOrEqual(1);
  });

  it('gets a department by id', async () => {
    const created = await supertest(app)
      .post('/api/departments')
      .set(headers)
      .send({ name: 'Physics' });
    const id = created.body.data.id;

    const res = await supertest(app).get(`/api/departments/${id}`).set(headers);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(id);
  });

  it('returns 404 for a missing department', async () => {
    const res = await supertest(app).get('/api/departments/999999').set(headers);
    expect(res.status).toBe(404);
  });

  it('updates a department', async () => {
    const created = await supertest(app)
      .post('/api/departments')
      .set(headers)
      .send({ name: 'Math Orig' });
    const id = created.body.data.id;

    const res = await supertest(app)
      .put(`/api/departments/${id}`)
      .set(headers)
      .send({ name: 'Math Updated', description: 'updated' });

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Math Updated');
    expect(res.body.data.description).toBe('updated');
  });

  it('rejects updating to a duplicate name', async () => {
    await supertest(app).post('/api/departments').set(headers).send({ name: 'Bio Unique' });
    const other = await supertest(app).post('/api/departments').set(headers).send({ name: 'Chem Unique' });

    const res = await supertest(app)
      .put(`/api/departments/${other.body.data.id}`)
      .set(headers)
      .send({ name: 'Bio Unique' });

    expect(res.status).toBe(409);
  });

  it('soft-deletes a department (excluded from list)', async () => {
    const created = await supertest(app)
      .post('/api/departments')
      .set(headers)
      .send({ name: 'History' });
    const id = created.body.data.id;

    const del = await supertest(app).delete(`/api/departments/${id}`).set(headers);
    expect(del.status).toBe(200);

    const get = await supertest(app).get(`/api/departments/${id}`).set(headers);
    expect(get.status).toBe(404);
  });

  it('requires authentication', async () => {
    const res = await supertest(app).get('/api/departments');
    expect(res.status).toBe(401);
  });

  it('requires admin role for create (teacher forbidden)', async () => {
    const { loginAs } = await import('./helpers.js');
    const { token } = await loginAs(app, 'dept-teacher@example.com', 'TEACHER');
    const res = await supertest(app)
      .post('/api/departments')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Should Fail' });
    expect(res.status).toBe(403);
  });
});
