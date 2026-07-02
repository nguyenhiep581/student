import { describe, it, expect, beforeAll } from 'vitest';
import supertest from 'supertest';
import type { Application } from 'express';
import { buildApp, resetTestDatabase, authHeaders } from './helpers.js';

let app: Application;
let headers: Record<string, string>;
let departmentId: number;

beforeAll(async () => {
  await resetTestDatabase();
  app = buildApp();
  headers = await authHeaders(app);

  // Create a department to attach students to.
  const res = await supertest(app)
    .post('/api/departments')
    .set(headers)
    .send({ name: 'Test Dept', description: 'for tests' });
  departmentId = res.body.data.id;
});

async function createStudent(code: string, email: string) {
  return supertest(app)
    .post('/api/students')
    .set(headers)
    .send({
      studentCode: code,
      firstName: 'First',
      lastName: 'Last',
      gender: 'MALE',
      dateOfBirth: '2002-05-10',
      email,
      status: 'ACTIVE',
      departmentId,
    });
}

describe('students endpoints', () => {
  it('creates a student', async () => {
    const res = await createStudent('S-TEST-1', 'student1@test.edu');
    expect(res.status).toBe(201);
    expect(res.body.data.studentCode).toBe('S-TEST-1');
  });

  it('rejects duplicate student code', async () => {
    const res = await createStudent('S-TEST-1', 'another@test.edu');
    expect(res.status).toBe(409);
  });

  it('rejects duplicate email', async () => {
    const res = await createStudent('S-TEST-2', 'student1@test.edu');
    expect(res.status).toBe(409);
  });

  it('rejects invalid payload (missing required fields)', async () => {
    const res = await supertest(app)
      .post('/api/students')
      .set(headers)
      .send({ firstName: 'Nope' });
    expect(res.status).toBe(400);
  });

  it('lists students with pagination', async () => {
    const res = await supertest(app).get('/api/students?page=1&limit=5').set(headers);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
    expect(res.body.pagination.totalItems).toBeGreaterThanOrEqual(1);
  });

  it('searches students by name', async () => {
    const res = await supertest(app).get('/api/students?search=First').set(headers);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('updates a student', async () => {
    const created = await createStudent('S-TEST-3', 'student3@test.edu');
    const id = created.body.data.id;

    const res = await supertest(app)
      .put(`/api/students/${id}`)
      .set(headers)
      .send({ firstName: 'Updated' });

    expect(res.status).toBe(200);
    expect(res.body.data.firstName).toBe('Updated');
  });

  it('soft-deletes and restores a student', async () => {
    const created = await createStudent('S-TEST-4', 'student4@test.edu');
    const id = created.body.data.id;

    const del = await supertest(app).delete(`/api/students/${id}`).set(headers);
    expect(del.status).toBe(200);

    const restore = await supertest(app).post(`/api/students/${id}/restore`).set(headers);
    expect(restore.status).toBe(200);
    expect(restore.body.data.deletedAt).toBeNull();
  });

  it('exports students as CSV', async () => {
    const res = await supertest(app).get('/api/students/export').set(headers);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.text).toContain('studentCode');
  });

  it('requires admin role for creation when unauthenticated', async () => {
    const res = await supertest(app)
      .post('/api/students')
      .send({ firstName: 'x' });
    expect(res.status).toBe(401);
  });
});
