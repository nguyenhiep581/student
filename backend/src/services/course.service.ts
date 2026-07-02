import { courseRepository, type CourseQuery } from '../repositories/course.repository.js';
import { departmentRepository } from '../repositories/department.repository.js';
import { teacherRepository } from '../repositories/teacher.repository.js';
import { ApiError } from '../utils/ApiError.js';
import type { CreateCourseInput, UpdateCourseInput } from '@sms/shared';

export const courseService = {
  async list(query: CourseQuery) {
    return courseRepository.findMany(query);
  },

  async getById(id: number) {
    const row = await courseRepository.findById(id);
    if (!row) throw ApiError.notFound('Course not found');
    return row;
  },

  async create(input: CreateCourseInput) {
    if (await courseRepository.findByCode(input.courseCode)) {
      throw ApiError.conflict('Course code already exists');
    }
    const dept = await departmentRepository.findById(input.departmentId);
    if (!dept) throw ApiError.badRequest('Referenced department does not exist');
    if (input.teacherId) {
      const teacher = await teacherRepository.findById(input.teacherId);
      if (!teacher) throw ApiError.badRequest('Referenced teacher does not exist');
    }
    return courseRepository.create({
      courseCode: input.courseCode,
      name: input.name,
      credit: input.credit,
      departmentId: input.departmentId,
      teacherId: input.teacherId ?? null,
    });
  },

  async update(id: number, input: UpdateCourseInput) {
    const existing = await this.getById(id);
    if (input.courseCode && input.courseCode !== existing.course.courseCode) {
      if (await courseRepository.findByCode(input.courseCode)) {
        throw ApiError.conflict('Course code already exists');
      }
    }
    if (input.departmentId) {
      const dept = await departmentRepository.findById(input.departmentId);
      if (!dept) throw ApiError.badRequest('Referenced department does not exist');
    }
    if (input.teacherId) {
      const teacher = await teacherRepository.findById(input.teacherId);
      if (!teacher) throw ApiError.badRequest('Referenced teacher does not exist');
    }
    const updated = await courseRepository.update(id, {
      ...(input.courseCode ? { courseCode: input.courseCode } : {}),
      ...(input.name ? { name: input.name } : {}),
      ...(input.credit !== undefined ? { credit: input.credit } : {}),
      ...(input.departmentId ? { departmentId: input.departmentId } : {}),
      ...(input.teacherId !== undefined ? { teacherId: input.teacherId } : {}),
    });
    return updated!;
  },

  async assignTeacher(courseId: number, teacherId: number | null) {
    await this.getById(courseId);
    if (teacherId !== null) {
      const teacher = await teacherRepository.findById(teacherId);
      if (!teacher) throw ApiError.badRequest('Referenced teacher does not exist');
    }
    const updated = await courseRepository.update(courseId, { teacherId });
    return updated!;
  },

  async remove(id: number) {
    await this.getById(id);
    await courseRepository.softDelete(id);
  },
};
