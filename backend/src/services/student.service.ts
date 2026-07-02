import { studentRepository, type StudentQuery } from '../repositories/student.repository.js';
import { departmentRepository } from '../repositories/department.repository.js';
import { ApiError } from '../utils/ApiError.js';
import type { CreateStudentInput, UpdateStudentInput } from '@sms/shared';

export const studentService = {
  async list(query: StudentQuery) {
    return studentRepository.findMany(query);
  },

  async getById(id: number) {
    const row = await studentRepository.findById(id);
    if (!row) throw ApiError.notFound('Student not found');
    return row;
  },

  async create(input: CreateStudentInput) {
    if (await studentRepository.findByCode(input.studentCode)) {
      throw ApiError.conflict('Student code already exists', [
        { field: 'studentCode', message: 'Student code already exists' },
      ]);
    }
    if (await studentRepository.findByEmail(input.email)) {
      throw ApiError.conflict('Email already exists', [
        { field: 'email', message: 'Email already exists' },
      ]);
    }
    const dept = await departmentRepository.findById(input.departmentId);
    if (!dept) throw ApiError.badRequest('Referenced department does not exist');

    return studentRepository.create({
      studentCode: input.studentCode,
      firstName: input.firstName,
      lastName: input.lastName,
      gender: input.gender,
      dateOfBirth: input.dateOfBirth,
      email: input.email,
      phone: input.phone ?? null,
      address: input.address ?? null,
      status: input.status,
      departmentId: input.departmentId,
    });
  },

  async update(id: number, input: UpdateStudentInput) {
    const existing = await this.getById(id);

    if (input.studentCode && input.studentCode !== existing.student.studentCode) {
      const dup = await studentRepository.findByCode(input.studentCode);
      if (dup) throw ApiError.conflict('Student code already exists');
    }
    if (input.email && input.email !== existing.student.email) {
      const dup = await studentRepository.findByEmail(input.email);
      if (dup) throw ApiError.conflict('Email already exists');
    }
    if (input.departmentId) {
      const dept = await departmentRepository.findById(input.departmentId);
      if (!dept) throw ApiError.badRequest('Referenced department does not exist');
    }

    const updated = await studentRepository.update(id, {
      ...(input.studentCode ? { studentCode: input.studentCode } : {}),
      ...(input.firstName ? { firstName: input.firstName } : {}),
      ...(input.lastName ? { lastName: input.lastName } : {}),
      ...(input.gender ? { gender: input.gender } : {}),
      ...(input.dateOfBirth ? { dateOfBirth: input.dateOfBirth } : {}),
      ...(input.email ? { email: input.email } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.address !== undefined ? { address: input.address } : {}),
      ...(input.status ? { status: input.status } : {}),
      ...(input.departmentId ? { departmentId: input.departmentId } : {}),
    });
    return updated!;
  },

  async remove(id: number) {
    await this.getById(id);
    await studentRepository.softDelete(id);
  },

  async restore(id: number) {
    const row = await studentRepository.restore(id);
    if (!row) throw ApiError.notFound('Student not found');
    return row;
  },

  async bulkRemove(ids: number[]) {
    return studentRepository.bulkSoftDelete(ids);
  },

  async updateAvatar(id: number, avatarUrl: string) {
    const row = await studentRepository.update(id, { avatarUrl });
    if (!row) throw ApiError.notFound('Student not found');
    return row;
  },
};
