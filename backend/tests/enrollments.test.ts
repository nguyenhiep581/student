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

async function enroll(courseId: number = chain.course.id, semester = 'FALL-2024', schoolYear = '2024-2025') {
  return supertest(app)
    .post('/api/enrollments')
    .set(headers)
    .send({
      studentId: chain.student.id,
      courseId,
      semester,
      schoolYear,
    });
}

describe('enrollments endpoints', () => {
  it('enrolls a student in a course', async () => {
    const res = await enroll();
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('ENROLLED');
  });

  it('rejects duplicate enrollment for the same term', async () => {
    const res = await enroll();
    expect(res.status).toBe(409);
  });

  it('allows the same course in a different term', async () => {
    const res = await enroll(chain.course.id, 'SPRING-2024', '2024-2025');
    expect(res.status).toBe(201);
  });

  it('rejects invalid semester format', async () => {
    const res = await supertest(app)
      .post('/api/enrollments')
      .set(headers)
      .send({
        studentId: chain.student.id,
        courseId: chain.course.id,
        semester: 'AUTUMN-2024',
        schoolYear: '2024-2025',
      });
    expect(res.status).toBe(400);
  });

  it('rejects when referenced student does not exist', async () => {
    const res = await supertest(app)
      .post('/api/enrollments')
      .set(headers)
      .send({
        studentId: 999999,
        courseId: chain.course.id,
        semester: 'SUMMER-2024',
        schoolYear: '2024-2025',
      });
    expect(res.status).toBe(400);
  });

  it('lists enrollments with joined student + course info', async () => {
    const res = await supertest(app).get('/api/enrollments?limit=20').set(headers);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    const row = res.body.data[0];
    expect(row.studentName).toBeTruthy();
    expect(row.courseName).toBeTruthy();
  });

  it('drops an enrollment (status -> DROPPED)', async () => {
    const created = await enroll(chain.course.id, 'SUMMER-2025', '2025-2026');
    const id = created.body.data.id;

    const res = await supertest(app).post(`/api/enrollments/${id}/drop`).set(headers);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('DROPPED');
  });

  it('transfers an enrollment to another course', async () => {
    const created = await enroll(chain.course.id, 'FALL-2026', '2026-2027');
    const id = created.body.data.id;

    const res = await supertest(app)
      .post(`/api/enrollments/${id}/transfer`)
      .set(headers)
      .send({ courseId: chain.course2.id });

    expect(res.status).toBe(200);
    expect(res.body.data.courseId).toBe(chain.course2.id);
    expect(res.body.data.status).toBe('TRANSFERRED');
  });

  it('rejects transfer into a course the student already has that term', async () => {
    // Enroll in course2 for a fresh term, then try to transfer course -> course2 same term.
    await enroll(chain.course2.id, 'SPRING-2027', '2027-2028');
    const created = await enroll(chain.course.id, 'SPRING-2027', '2027-2028');

    const res = await supertest(app)
      .post(`/api/enrollments/${created.body.data.id}/transfer`)
      .set(headers)
      .send({ courseId: chain.course2.id });

    expect(res.status).toBe(409);
  });

  it('updates an enrollment status', async () => {
    const created = await enroll(chain.course.id, 'FALL-2028', '2028-2029');
    const res = await supertest(app)
      .put(`/api/enrollments/${created.body.data.id}`)
      .set(headers)
      .send({ status: 'COMPLETED' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('COMPLETED');
  });

  it('soft-deletes an enrollment', async () => {
    const created = await enroll(chain.course.id, 'SUMMER-2029', '2029-2030');
    const id = created.body.data.id;

    const del = await supertest(app).delete(`/api/enrollments/${id}`).set(headers);
    expect(del.status).toBe(200);

    const get = await supertest(app).get(`/api/enrollments/${id}`).set(headers);
    expect(get.status).toBe(404);
  });
});
