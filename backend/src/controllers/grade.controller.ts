import type { Request, Response } from 'express';
import { gradeService } from '../services/grade.service.js';
import { recordAudit } from '../services/audit.service.js';
import { sendSuccess, buildPagination } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseListQuery, parseFilter } from '../utils/query.js';

export const listGrades = asyncHandler(async (req: Request, res: Response) => {
  const q = parseListQuery(req.query);
  const filter = parseFilter(q.filter);
  const { rows, total } = await gradeService.list({
    page: q.page,
    limit: q.limit,
    studentId: filter.studentId ? Number(filter.studentId) : undefined,
    courseId: filter.courseId ? Number(filter.courseId) : undefined,
  });
  return sendSuccess(res, {
    message: 'Grades retrieved',
    data: rows.map((r) => ({
      ...r.grade,
      enrollmentId: r.enrollmentId,
      studentId: r.studentId,
      studentCode: r.studentCode,
      studentName: [r.studentName, r.studentLastName].filter(Boolean).join(' '),
      courseId: r.courseId,
      courseCode: r.courseCode,
      courseName: r.courseName,
      credit: r.credit,
      semester: r.semester,
      schoolYear: r.schoolYear,
    })),
    pagination: buildPagination(q.page, q.limit, total),
  });
});

export const getGrade = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const grade = await gradeService.getById(id);
  return sendSuccess(res, { message: 'Grade retrieved', data: grade });
});

export const createGrade = asyncHandler(async (req: Request, res: Response) => {
  const grade = await gradeService.create(req.body);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'CREATE',
    entity: 'grade',
    entityId: grade.id,
    description: `Entered grade for enrollment #${grade.enrollmentId}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Grade created', data: grade, status: 201 });
});

export const updateGrade = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const grade = await gradeService.update(id, req.body);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'UPDATE',
    entity: 'grade',
    entityId: grade.id,
    description: `Updated grade #${id}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Grade updated', data: grade });
});

export const deleteGrade = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  await gradeService.remove(id);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'DELETE',
    entity: 'grade',
    entityId: id,
    description: `Deleted grade #${id}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Grade deleted', data: null });
});
