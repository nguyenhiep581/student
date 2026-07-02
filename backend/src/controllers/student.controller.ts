import type { Request, Response } from 'express';
import Papa from 'papaparse';
import { studentService } from '../services/student.service.js';
import { recordAudit } from '../services/audit.service.js';
import { sendSuccess, buildPagination } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseListQuery, parseSort, parseFilter } from '../utils/query.js';
import { ApiError } from '../utils/ApiError.js';
import { createStudentSchema } from '@sms/shared';

const COLUMN_MAP: Record<string, string> = {
  id: 'id',
  firstName: 'firstName',
  lastName: 'lastName',
  email: 'email',
  studentCode: 'studentCode',
  status: 'status',
  gpa: 'gpa',
  createdAt: 'createdAt',
};

export const listStudents = asyncHandler(async (req: Request, res: Response) => {
  const q = parseListQuery(req.query);
  const filter = parseFilter(q.filter);
  const [sortColumn, sortDir] = parseSort(q.sort, COLUMN_MAP);

  const { rows, total } = await studentService.list({
    page: q.page,
    limit: q.limit,
    search: q.search,
    sortColumn,
    sortDir,
    status: filter.status,
    gender: filter.gender,
    departmentId: filter.departmentId ? Number(filter.departmentId) : undefined,
  });

  const data = rows.map((r) => ({ ...r.student, departmentName: r.departmentName }));
  return sendSuccess(res, {
    message: 'Students retrieved',
    data,
    pagination: buildPagination(q.page, q.limit, total),
  });
});

export const getStudent = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const row = await studentService.getById(id);
  return sendSuccess(res, {
    message: 'Student retrieved',
    data: { ...row.student, departmentName: row.departmentName, departmentDescription: row.departmentDescription },
  });
});

export const createStudent = asyncHandler(async (req: Request, res: Response) => {
  const student = await studentService.create(req.body);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'CREATE',
    entity: 'student',
    entityId: student.id,
    description: `Created student ${student.studentCode}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Student created', data: student, status: 201 });
});

export const updateStudent = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const student = await studentService.update(id, req.body);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'UPDATE',
    entity: 'student',
    entityId: student.id,
    description: `Updated student ${student.studentCode}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Student updated', data: student });
});

export const deleteStudent = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  await studentService.remove(id);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'DELETE',
    entity: 'student',
    entityId: id,
    description: `Deleted student #${id}`,
    ip: req.ip,
  });
  return sendSuccess(res, { message: 'Student deleted', data: null });
});

export const restoreStudent = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const student = await studentService.restore(id);
  return sendSuccess(res, { message: 'Student restored', data: student });
});

export const bulkDeleteStudents = asyncHandler(async (req: Request, res: Response) => {
  const { ids } = req.body;
  const removed = await studentService.bulkRemove(ids);
  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'BULK_DELETE',
    entity: 'student',
    description: `Bulk deleted ${removed.length} students`,
    meta: { ids: removed },
    ip: req.ip,
  });
  return sendSuccess(res, { message: `${removed.length} students deleted`, data: { count: removed.length } });
});

/** GET /api/students/export -> CSV download (all non-deleted students). */
export const exportStudents = asyncHandler(async (req: Request, res: Response) => {
  const { rows } = await studentService.list({
    page: 1,
    limit: 10000,
    sortColumn: 'id',
    sortDir: 'asc',
    status: req.query.status as string | undefined,
    departmentId: req.query.departmentId ? Number(req.query.departmentId) : undefined,
    search: req.query.search as string | undefined,
  });

  const flat = rows.map((r) => ({
    studentCode: r.student.studentCode,
    firstName: r.student.firstName,
    lastName: r.student.lastName,
    gender: r.student.gender,
    dateOfBirth: r.student.dateOfBirth,
    email: r.student.email,
    phone: r.student.phone ?? '',
    address: r.student.address ?? '',
    status: r.student.status,
    departmentId: r.student.departmentId,
    departmentName: r.departmentName ?? '',
    gpa: r.student.gpa ?? 0,
  }));

  const csv = Papa.unparse(flat);

  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'EXPORT',
    entity: 'student',
    description: `Exported ${flat.length} students to CSV`,
    ip: req.ip,
  });

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="students.csv"');
  return res.status(200).send(csv);
});

/** POST /api/students/import (CSV text body or multipart file). */
export const importStudents = asyncHandler(async (req: Request, res: Response) => {
  let csvText = '';

  if (req.file) {
    csvText = req.file.buffer.toString('utf-8');
  } else if (typeof req.body === 'string') {
    csvText = req.body;
  } else if (req.body?.csv && typeof req.body.csv === 'string') {
    csvText = req.body.csv;
  } else {
    throw ApiError.badRequest('Provide a CSV file or a "csv" text field');
  }

  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const results = { created: 0, failed: 0, errors: [] as Array<{ row: number; message: string }> };

  for (let i = 0; i < parsed.data.length; i++) {
    const row = parsed.data[i];
    const payload = {
      studentCode: row.studentCode,
      firstName: row.firstName,
      lastName: row.lastName,
      gender: row.gender,
      dateOfBirth: row.dateOfBirth,
      email: row.email,
      phone: row.phone || undefined,
      address: row.address || undefined,
      status: (row.status || 'ACTIVE') as 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'SUSPENDED',
      departmentId: Number(row.departmentId),
    };
    const valid = createStudentSchema.safeParse(payload);
    if (!valid.success) {
      results.failed++;
      results.errors.push({
        row: i + 2,
        message: valid.error.issues.map((e) => e.message).join('; '),
      });
      continue;
    }
    try {
      await studentService.create(valid.data);
      results.created++;
    } catch (err) {
      results.failed++;
      results.errors.push({ row: i + 2, message: (err as Error).message });
    }
  }

  await recordAudit({
    userId: req.user?.id ?? null,
    action: 'IMPORT',
    entity: 'student',
    description: `Imported students: ${results.created} created, ${results.failed} failed`,
    meta: results,
    ip: req.ip,
  });

  return sendSuccess(res, { message: 'Import completed', data: results });
});
