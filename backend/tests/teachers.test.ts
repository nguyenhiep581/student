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

  const dept = await supertest(app)
    .post('/api/departments')
    .set(headers)
    .send({ name: 'Teacher Dept', description: 'for teachers' });
  departmentId = dept.body.data.id;
});

async function createTeacher(code: string, email: string) {
  return supertest(app).post('/api/teachers').set(headers).send({
    teacherCode: code,
    firstName: 'Prof',
    lastName: 'Test',
    email,
    departmentId,
  });
}

describe('teachers endpoints', () => {
  it('creates a teacher', async () => {
    const res = await createTeacher('T-TEST-1', 'teacher1@test.edu');
    expect(res.status).toBe(201);
    expect(res.body.data.teacherCode).toBe('T-TEST-1');
  });

  it('rejects duplicate teacher code', async () => {
    const res = await createTeacher('T-TEST-1', 'other@test.edu');
    expect(res.status).toBe(409);
  });

  it('rejects duplicate email', async () => {
    const res = await createTeacher('T-TEST-2', 'teacher1@test.edu');
    expect(res.status).toBe(409);
  });

  it('rejects invalid payload', async () => {
    const res = await supertest(app).post('/api/teachers').set(headers).send({ firstName: 'x' });
    expect(res.status).toBe(400);
  });

  it('rejects when referenced department does not exist', async () => {
    const res = await supertest(app)
      .post('/api/teachers')
      .set(headers)
      .send({
        teacherCode: 'T-BAD-1',
        firstName: 'Bad',
        lastName: 'Dept',
        email: 'baddept@test.edu',
        departmentId: 999999,
      });
    expect(res.status).toBe(400);
  });

  it('lists teachers with pagination and joins department name', async () => {
    const res = await supertest(app).get('/api/teachers?limit=5').set(headers);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].departmentName).toBe('Teacher Dept');
  });

  it('searches teachers by name', async () => {
    const res = await supertest(app).get('/api/teachers?search=Prof').set(headers);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('updates a teacher', async () => {
    const created = await createTeacher('T-UPD-1', 'upd@test.edu');
    const id = created.body.data.id;

    const res = await supertest(app)
      .put(`/api/teachers/${id}`)
      .set(headers)
      .send({ firstName: 'Updated' });

    expect(res.status).toBe(200);
    expect(res.body.data.firstName).toBe('Updated');
  });

  it('soft-deletes a teacher', async () => {
    const created = await createTeacher('T-DEL-1', 'del@test.edu');
    const id = created.body.data.id;

    const del = await supertest(app).delete(`/api/teachers/${id}`).set(headers);
    expect(del.status).toBe(200);

    const get = await supertest(app).get(`/api/teachers/${id}`).set(headers);
    expect(get.status).toBe(404);
  });

  it('requires admin role for create (teacher forbidden)', async () => {
    const { loginAs } = await import('./helpers.js');
    const { token } = await loginAs(app, 'tcr-teacher@example.com', 'TEACHER');
    const res = await supertest(app)
      .post('/api/teachers')
      .set('Authorization', `Bearer ${token}`)
      .send({ teacherCode: 'X', firstName: 'Y', lastName: 'Z', email: 'z@test.edu', departmentId });
    expect(res.status).toBe(403);
  });
});
