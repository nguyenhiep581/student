import { describe, it, expect, beforeAll } from 'vitest';
import supertest from 'supertest';
import type { Application } from 'express';
import { buildApp, resetTestDatabase, authHeaders, seedChain } from './helpers.js';
import type { SeededChain } from './helpers.js';

let app: Application;
let headers: Record<string, string>;
let chain: SeededChain;
let enrollmentId: number;
let gradeId: number;

beforeAll(async () => {
  await resetTestDatabase();
  app = buildApp();
  headers = await authHeaders(app);
  chain = await seedChain(app);

  // Enroll the seeded student so we can attach a grade.
  const enrollment = await supertest(app)
    .post('/api/enrollments')
    .set(headers)
    .send({
      studentId: chain.student.id,
      courseId: chain.course.id,
      semester: 'FALL-2024',
      schoolYear: '2024-2025',
    });
  enrollmentId = enrollment.body.data.id;
});

describe('grades endpoints (integration)', () => {
  it('creates a grade and auto-computes average + letter', async () => {
    // 90/90/90 -> avg 90 -> A
    const res = await supertest(app)
      .post('/api/grades')
      .set(headers)
      .send({ enrollmentId, midterm: 90, final: 90, assignment: 90 });

    expect(res.status).toBe(201);
    expect(res.body.data.average).toBe(90);
    expect(res.body.data.letterGrade).toBe('A');
    gradeId = res.body.data.id;
  });

  it('rejects a second grade for the same enrollment', async () => {
    const res = await supertest(app)
      .post('/api/grades')
      .set(headers)
      .send({ enrollmentId, midterm: 50, final: 50, assignment: 50 });
    expect(res.status).toBe(409);
  });

  it('rejects invalid scores (out of range)', async () => {
    const res = await supertest(app)
      .post('/api/grades')
      .set(headers)
      .send({ enrollmentId: 999, midterm: 200, final: -5, assignment: 50 });
    expect(res.status).toBe(400);
  });

  it('updates a grade and recomputes average + letter', async () => {
    // 50/50/50 -> avg 50 -> F
    const res = await supertest(app)
      .put(`/api/grades/${gradeId}`)
      .set(headers)
      .send({ midterm: 50, final: 50, assignment: 50 });

    expect(res.status).toBe(200);
    expect(res.body.data.average).toBe(50);
    expect(res.body.data.letterGrade).toBe('F');
  });

  it('recomputes the student GPA after a grade is entered', async () => {
    // Fetch the student; their gpa should reflect the F (0.0) from the single 3-credit course.
    const res = await supertest(app)
      .get(`/api/students/${chain.student.id}`)
      .set(headers);

    expect(res.status).toBe(200);
    expect(res.body.data.gpa).toBe(0);
  });

  it('lists grades with joined student + course info', async () => {
    const res = await supertest(app).get('/api/grades?limit=20').set(headers);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    const row = res.body.data[0];
    expect(row.studentName).toBeTruthy();
    expect(row.courseName).toBeTruthy();
    expect(row.letterGrade).toBeTruthy();
  });

  it('recomputes student GPA after grade deletion', async () => {
    const del = await supertest(app).delete(`/api/grades/${gradeId}`).set(headers);
    expect(del.status).toBe(200);

    const student = await supertest(app)
      .get(`/api/students/${chain.student.id}`)
      .set(headers);
    // No grades left -> GPA back to 0.
    expect(student.body.data.gpa).toBe(0);
  });

  it('requires admin/teacher role (student forbidden to enter grades)', async () => {
    const { loginAs } = await import('./helpers.js');
    const { token } = await loginAs(app, 'grade-student@example.com', 'STUDENT');
    const res = await supertest(app)
      .post('/api/grades')
      .set('Authorization', `Bearer ${token}`)
      .send({ enrollmentId, midterm: 80, final: 80, assignment: 80 });
    expect(res.status).toBe(403);
  });
});
