import { describe, it, expect, beforeAll } from 'vitest';
import supertest from 'supertest';
import type { Application } from 'express';
import { buildApp, resetTestDatabase, authHeaders, seedChain } from './helpers.js';
import type { SeededChain } from './helpers.js';

let app: Application;
let headers: Record<string, string>;
let chain: SeededChain;

beforeAll(async () => {
  await resetTestDatabase();
  app = buildApp();
  headers = await authHeaders(app);
  chain = await seedChain(app);
});

async function createCourse(code: string, name: string, teacherId: number | null = null) {
  return supertest(app)
    .post('/api/courses')
    .set(headers)
    .send({
      courseCode: code,
      name,
      credit: 3,
      departmentId: chain.department.id,
      teacherId,
    });
}

describe('courses endpoints', () => {
  it('creates a course', async () => {
    const res = await createCourse('C-TEST-1', 'Test Course 1');
    expect(res.status).toBe(201);
    expect(res.body.data.courseCode).toBe('C-TEST-1');
  });

  it('rejects duplicate course code', async () => {
    const res = await createCourse('C-TEST-1', 'Dup Code');
    expect(res.status).toBe(409);
  });

  it('rejects invalid payload', async () => {
    const res = await supertest(app).post('/api/courses').set(headers).send({ name: 'no code' });
    expect(res.status).toBe(400);
  });

  it('rejects when referenced department does not exist', async () => {
    const res = await supertest(app)
      .post('/api/courses')
      .set(headers)
      .send({ courseCode: 'C-BAD', name: 'Bad', credit: 3, departmentId: 999999 });
    expect(res.status).toBe(400);
  });

  it('lists courses with department + teacher names joined', async () => {
    const res = await supertest(app).get('/api/courses?limit=20').set(headers);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    const seeded = res.body.data.find((c: { courseCode: string }) => c.courseCode === 'CHAIN-101');
    expect(seeded.teacherName).toContain('Chain');
  });

  it('gets a course by id', async () => {
    const res = await supertest(app).get(`/api/courses/${chain.course.id}`).set(headers);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(chain.course.id);
  });

  it('updates a course', async () => {
    const res = await supertest(app)
      .put(`/api/courses/${chain.course.id}`)
      .set(headers)
      .send({ name: 'Renamed Course', credit: 4 });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Renamed Course');
    expect(res.body.data.credit).toBe(4);
  });

  it('assigns a teacher to a course', async () => {
    const res = await supertest(app)
      .post(`/api/courses/${chain.course2.id}/assign-teacher`)
      .set(headers)
      .send({ teacherId: chain.teacher.id });
    expect(res.status).toBe(200);
    expect(res.body.data.teacherId).toBe(chain.teacher.id);
  });

  it('unassigns a teacher (teacherId null)', async () => {
    const res = await supertest(app)
      .post(`/api/courses/${chain.course2.id}/assign-teacher`)
      .set(headers)
      .send({ teacherId: null });
    expect(res.status).toBe(200);
    expect(res.body.data.teacherId).toBeNull();
  });

  it('lists enrolled students for a course', async () => {
    // Enroll the seeded student first.
    await supertest(app)
      .post('/api/enrollments')
      .set(headers)
      .send({
        studentId: chain.student.id,
        courseId: chain.course.id,
        semester: 'FALL-2024',
        schoolYear: '2024-2025',
      })
      .ok(() => true);

    const res = await supertest(app)
      .get(`/api/courses/${chain.course.id}/students`)
      .set(headers);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].studentCode).toBe('S-CHAIN-1');
  });

  it('soft-deletes a course', async () => {
    const created = await createCourse('C-DEL-1', 'Delete Me');
    const id = created.body.data.id;

    const del = await supertest(app).delete(`/api/courses/${id}`).set(headers);
    expect(del.status).toBe(200);

    const get = await supertest(app).get(`/api/courses/${id}`).set(headers);
    expect(get.status).toBe(404);
  });

  it('requires admin role for create (teacher forbidden)', async () => {
    const { loginAs } = await import('./helpers.js');
    const { token } = await loginAs(app, 'course-teacher@example.com', 'TEACHER');
    const res = await supertest(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseCode: 'X', name: 'Y', credit: 3, departmentId: chain.department.id });
    expect(res.status).toBe(403);
  });
});
