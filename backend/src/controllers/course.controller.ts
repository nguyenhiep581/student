import type { Request, Response } from 'express';
import { courseService } from '../services/course.service.js';
import { enrollmentService } from '../services/enrollment.service.js';
import { recordAudit } from '../services/audit.service.js';
import { sendSuccess, buildPagination } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseListQuery, parseSort, parseFilter } from '../utils/query.js';
import { ApiError } from '../utils/ApiError.js';
import { z } from 'zod';

const COLUMN_MAP: Record<string, string> = {
  id: 'id',
  name: 'name',
  courseCode: 'courseCode',
  credit: 'credit',
  createdAt: 'createdAt',
};

export const listCourses = asyncHandler(async (req: Request, res: Response) => {
  const q = parseListQuery(req.query);
  const filter = parseFilter(q.filter);
  const [sortColumn, sortDir] = parseSort(q.sort, COLUMN_MAP);
  const { rows, total } = await courseService.list({
    page: q.page,
    limit: q.limit,
    search: q.search,
    sortColumn,
    sortDir,
    departmentId: filter.departmentId ? Number(filter.departmentId) : undefined,
    teacherId: filter.teacherId ? Number(filter.teacherId) : undefined,
  });
  return sendSuccess(res, {
    message: 'Courses retrieved',
    data: rows.map((r) => ({
      ...r.course,
      departmentName: r.departmentName,
      teacherName: [r.teacherFirstName, r.teacherLastName].filter(Boolean).join(' ') || null,
    })),
    pagination: buildPagination(q.page, q.limit, total),
  });
});

export const getCourse = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const row = await courseService.getById(id);
  return sendSuccess(res, {
    message: 'Course retrieved',
    data: {
      ...row.course,
      departmentName: row.departmentName,
      teacherName: [row.teacherFirstName, row.teacherLastName].filter(Boolean).join(' ') || null,
      teacherEmail: row.teacherEmail,
    },
  });
});

export const createCourse = asyncHandler(async (req: Request, res: Response) => {
  const course = await courseService.create(req.body);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'CREATE',
    entity: 'course',
    entityId: course.id,
    description: `Created course ${course.courseCode}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Course created', data: course, status: 201 });
});

export const updateCourse = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const course = await courseService.update(id, req.body);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'UPDATE',
    entity: 'course',
    entityId: course.id,
    description: `Updated course ${course.courseCode}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Course updated', data: course });
});

export const deleteCourse = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  await courseService.remove(id);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'DELETE',
    entity: 'course',
    entityId: id,
    description: `Deleted course #${id}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Course deleted', data: null });
});

const assignTeacherSchema = z.object({
  teacherId: z.number().int().positive().nullable(),
});

/** POST /api/courses/:id/assign-teacher */
export const assignTeacher = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const parsed = assignTeacherSchema.safeParse(req.body);
  if (!parsed.success) {
    throw ApiError.badRequest('teacherId is required (number or null)');
  }
  const course = await courseService.assignTeacher(id, parsed.data.teacherId);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'UPDATE',
    entity: 'course',
    entityId: course.id,
    description: `Assigned teacher ${parsed.data.teacherId ?? 'none'} to course ${course.courseCode}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Teacher assigned', data: course });
});

/** GET /api/courses/:id/students -> list enrolled students */
export const getCourseStudents = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const q = parseListQuery(req.query);
  const result = await enrollmentService.listByCourse(id, {
    page: q.page,
    limit: q.limit,
    search: q.search,
  });
  return sendSuccess(res, {
    message: 'Enrolled students retrieved',
    data: result.rows,
    pagination: buildPagination(q.page, q.limit, result.total),
  });
});
