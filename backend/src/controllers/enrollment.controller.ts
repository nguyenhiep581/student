import type { Request, Response } from 'express';
import { enrollmentService } from '../services/enrollment.service.js';
import { recordAudit } from '../services/audit.service.js';
import { sendSuccess, buildPagination } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseListQuery, parseSort, parseFilter } from '../utils/query.js';
import { ApiError } from '../utils/ApiError.js';
import { z } from 'zod';

const COLUMN_MAP: Record<string, string> = {
  id: 'id',
  semester: 'semester',
  schoolYear: 'schoolYear',
  status: 'status',
  createdAt: 'createdAt',
};

export const listEnrollments = asyncHandler(async (req: Request, res: Response) => {
  const q = parseListQuery(req.query);
  const filter = parseFilter(q.filter);
  const [sortColumn, sortDir] = parseSort(q.sort, COLUMN_MAP);
  const { rows, total } = await enrollmentService.list({
    page: q.page,
    limit: q.limit,
    search: q.search,
    sortColumn,
    sortDir,
    studentId: filter.studentId ? Number(filter.studentId) : undefined,
    courseId: filter.courseId ? Number(filter.courseId) : undefined,
    status: filter.status,
    semester: filter.semester,
    schoolYear: filter.schoolYear,
  });
  return sendSuccess(res, {
    message: 'Enrollments retrieved',
    data: rows.map((r) => ({
      ...r.enrollment,
      studentCode: r.studentCode,
      studentName: [r.studentName, r.studentLastName].filter(Boolean).join(' '),
      studentEmail: r.studentEmail,
      courseCode: r.courseCode,
      courseName: r.courseName,
      credit: r.credit,
      gradeAverage: r.gradeAverage,
      gradeLetter: r.gradeLetter,
    })),
    pagination: buildPagination(q.page, q.limit, total),
  });
});

export const getEnrollment = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const enrollment = await enrollmentService.getById(id);
  return sendSuccess(res, { message: 'Enrollment retrieved', data: enrollment });
});

export const createEnrollment = asyncHandler(async (req: Request, res: Response) => {
  const enrollment = await enrollmentService.create(req.body);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'CREATE',
    entity: 'enrollment',
    entityId: enrollment.id,
    description: `Enrolled student #${enrollment.studentId} in course #${enrollment.courseId}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Enrollment created', data: enrollment, status: 201 });
});

export const updateEnrollment = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const enrollment = await enrollmentService.update(id, req.body);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'UPDATE',
    entity: 'enrollment',
    entityId: enrollment.id,
    description: `Updated enrollment #${id}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Enrollment updated', data: enrollment });
});

export const deleteEnrollment = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  await enrollmentService.remove(id);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'DELETE',
    entity: 'enrollment',
    entityId: id,
    description: `Deleted enrollment #${id}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Enrollment deleted', data: null });
});

export const dropEnrollment = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const enrollment = await enrollmentService.drop(id);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'UPDATE',
    entity: 'enrollment',
    entityId: id,
    description: `Dropped enrollment #${id}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Course dropped', data: enrollment });
});

const transferSchema = z.object({ courseId: z.number().int().positive() });

export const transferEnrollment = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const parsed = transferSchema.safeParse(req.body);
  if (!parsed.success) throw ApiError.badRequest('courseId is required');
  const enrollment = await enrollmentService.transfer(id, parsed.data.courseId);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'UPDATE',
    entity: 'enrollment',
    entityId: id,
    description: `Transferred enrollment #${id} to course #${parsed.data.courseId}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Transferred to new course', data: enrollment });
});
