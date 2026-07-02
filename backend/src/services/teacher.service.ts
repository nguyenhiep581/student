import { teacherRepository, type TeacherQuery } from '../repositories/teacher.repository.js';
import { departmentRepository } from '../repositories/department.repository.js';
import { ApiError } from '../utils/ApiError.js';
import type { CreateTeacherInput, UpdateTeacherInput } from '@sms/shared';

export const teacherService = {
  async list(query: TeacherQuery) {
    return teacherRepository.findMany(query);
  },

  async getById(id: number) {
    const row = await teacherRepository.findById(id);
    if (!row) throw ApiError.notFound('Teacher not found');
    return row;
  },

  async create(input: CreateTeacherInput) {
    if (await teacherRepository.findByCode(input.teacherCode)) {
      throw ApiError.conflict('Teacher code already exists');
    }
    if (await teacherRepository.findByEmail(input.email)) {
      throw ApiError.conflict('Email already exists');
    }
    const dept = await departmentRepository.findById(input.departmentId);
    if (!dept) throw ApiError.badRequest('Referenced department does not exist');

    return teacherRepository.create({
      teacherCode: input.teacherCode,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone ?? null,
      departmentId: input.departmentId,
    });
  },

  async update(id: number, input: UpdateTeacherInput) {
    const existing = await this.getById(id);
    if (input.teacherCode && input.teacherCode !== existing.teacher.teacherCode) {
      if (await teacherRepository.findByCode(input.teacherCode)) {
        throw ApiError.conflict('Teacher code already exists');
      }
    }
    if (input.email && input.email !== existing.teacher.email) {
      if (await teacherRepository.findByEmail(input.email)) {
        throw ApiError.conflict('Email already exists');
      }
    }
    if (input.departmentId) {
      const dept = await departmentRepository.findById(input.departmentId);
      if (!dept) throw ApiError.badRequest('Referenced department does not exist');
    }
    const updated = await teacherRepository.update(id, {
      ...(input.teacherCode ? { teacherCode: input.teacherCode } : {}),
      ...(input.firstName ? { firstName: input.firstName } : {}),
      ...(input.lastName ? { lastName: input.lastName } : {}),
      ...(input.email ? { email: input.email } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.departmentId ? { departmentId: input.departmentId } : {}),
    });
    return updated!;
  },

  async remove(id: number) {
    await this.getById(id);
    await teacherRepository.softDelete(id);
  },
};
