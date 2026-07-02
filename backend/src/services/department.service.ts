import { departmentRepository, type DepartmentQuery } from '../repositories/department.repository.js';
import { ApiError } from '../utils/ApiError.js';
import type { CreateDepartmentInput, UpdateDepartmentInput } from '@sms/shared';

export const departmentService = {
  async list(query: DepartmentQuery) {
    const { rows, total } = await departmentRepository.findMany(query);
    return { rows, total };
  },

  async getById(id: number) {
    const dept = await departmentRepository.findById(id);
    if (!dept) throw ApiError.notFound('Department not found');
    return dept;
  },

  async create(input: CreateDepartmentInput) {
    const existing = await departmentRepository.findByName(input.name);
    if (existing) throw ApiError.conflict('A department with this name already exists');
    return departmentRepository.create(input);
  },

  async update(id: number, input: UpdateDepartmentInput) {
    await this.getById(id); // throws 404 if missing
    if (input.name) {
      const existing = await departmentRepository.findByName(input.name);
      if (existing && existing.id !== id) {
        throw ApiError.conflict('A department with this name already exists');
      }
    }
    const updated = await departmentRepository.update(id, input);
    return updated!;
  },

  async remove(id: number) {
    await this.getById(id);
    await departmentRepository.softDelete(id);
  },
};
