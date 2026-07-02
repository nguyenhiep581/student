import type { Request, Response } from 'express';
import { departmentService } from '../services/department.service.js';
import { recordAudit } from '../services/audit.service.js';
import { sendSuccess, buildPagination } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseListQuery, parseSort } from '../utils/query.js';

const COLUMN_MAP: Record<string, string> = {
  id: 'id',
  name: 'name',
  description: 'description',
  createdAt: 'created_at',
};

export const listDepartments = asyncHandler(async (req: Request, res: Response) => {
  const q = parseListQuery(req.query);
  const [sortColumn, sortDir] = parseSort(q.sort, COLUMN_MAP);
  const { rows, total } = await departmentService.list({
    page: q.page,
    limit: q.limit,
    search: q.search,
    sortColumn,
    sortDir,
  });
  return sendSuccess(res, {
    message: 'Departments retrieved',
    data: rows,
    pagination: buildPagination(q.page, q.limit, total),
  });
});

export const getDepartment = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const dept = await departmentService.getById(id);
  return sendSuccess(res, { message: 'Department retrieved', data: dept });
});

export const createDepartment = asyncHandler(async (req: Request, res: Response) => {
  const dept = await departmentService.create(req.body);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'CREATE',
    entity: 'department',
    entityId: dept.id,
    description: `Created department ${dept.name}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Department created', data: dept, status: 201 });
});

export const updateDepartment = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const dept = await departmentService.update(id, req.body);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'UPDATE',
    entity: 'department',
    entityId: dept.id,
    description: `Updated department ${dept.name}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Department updated', data: dept });
});

export const deleteDepartment = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  await departmentService.remove(id);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'DELETE',
    entity: 'department',
    entityId: id,
    description: `Deleted department #${id}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Department deleted', data: null });
});
