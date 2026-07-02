import type { Request, Response } from 'express';
import { teacherService } from '../services/teacher.service.js';
import { recordAudit } from '../services/audit.service.js';
import { sendSuccess, buildPagination } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseListQuery, parseSort, parseFilter } from '../utils/query.js';

const COLUMN_MAP: Record<string, string> = {
  id: 'id',
  firstName: 'firstName',
  lastName: 'lastName',
  email: 'email',
  teacherCode: 'teacherCode',
  createdAt: 'createdAt',
};

export const listTeachers = asyncHandler(async (req: Request, res: Response) => {
  const q = parseListQuery(req.query);
  const filter = parseFilter(q.filter);
  const [sortColumn, sortDir] = parseSort(q.sort, COLUMN_MAP);
  const { rows, total } = await teacherService.list({
    page: q.page,
    limit: q.limit,
    search: q.search,
    sortColumn,
    sortDir,
    departmentId: filter.departmentId ? Number(filter.departmentId) : undefined,
  });
  return sendSuccess(res, {
    message: 'Teachers retrieved',
    data: rows.map((r) => ({ ...r.teacher, departmentName: r.departmentName })),
    pagination: buildPagination(q.page, q.limit, total),
  });
});

export const getTeacher = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const row = await teacherService.getById(id);
  return sendSuccess(res, {
    message: 'Teacher retrieved',
    data: { ...row.teacher, departmentName: row.departmentName },
  });
});

export const createTeacher = asyncHandler(async (req: Request, res: Response) => {
  const teacher = await teacherService.create(req.body);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'CREATE',
    entity: 'teacher',
    entityId: teacher.id,
    description: `Created teacher ${teacher.teacherCode}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Teacher created', data: teacher, status: 201 });
});

export const updateTeacher = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const teacher = await teacherService.update(id, req.body);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'UPDATE',
    entity: 'teacher',
    entityId: teacher.id,
    description: `Updated teacher ${teacher.teacherCode}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Teacher updated', data: teacher });
});

export const deleteTeacher = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  await teacherService.remove(id);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'DELETE',
    entity: 'teacher',
    entityId: id,
    description: `Deleted teacher #${id}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Teacher deleted', data: null });
});
