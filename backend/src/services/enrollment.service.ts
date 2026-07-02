import { enrollmentRepository, type EnrollmentQuery } from '../repositories/enrollment.repository.js';
import { studentRepository } from '../repositories/student.repository.js';
import { courseRepository } from '../repositories/course.repository.js';
import { ApiError } from '../utils/ApiError.js';
import type { CreateEnrollmentInput, UpdateEnrollmentInput } from '@sms/shared';

export const enrollmentService = {
  async list(query: EnrollmentQuery) {
    return enrollmentRepository.findMany(query);
  },

  async getById(id: number) {
    const row = await enrollmentRepository.findById(id);
    if (!row) throw ApiError.notFound('Enrollment not found');
    return row;
  },

  async create(input: CreateEnrollmentInput) {
    const student = await studentRepository.findById(input.studentId);
    if (!student) throw ApiError.badRequest('Referenced student does not exist');
    const course = await courseRepository.findById(input.courseId);
    if (!course) throw ApiError.badRequest('Referenced course does not exist');

    const existing = await enrollmentRepository.findActive(
      input.studentId,
      input.courseId,
      input.semester,
      input.schoolYear,
    );
    if (existing) {
      throw ApiError.conflict('Student is already enrolled in this course for the given term');
    }

    return enrollmentRepository.create({
      studentId: input.studentId,
      courseId: input.courseId,
      semester: input.semester,
      schoolYear: input.schoolYear,
      status: input.status,
    });
  },

  async update(id: number, input: UpdateEnrollmentInput) {
    await this.getById(id);
    const updated = await enrollmentRepository.update(id, {
      ...(input.semester ? { semester: input.semester } : {}),
      ...(input.schoolYear ? { schoolYear: input.schoolYear } : {}),
      ...(input.status ? { status: input.status } : {}),
      ...(input.studentId ? { studentId: input.studentId } : {}),
      ...(input.courseId ? { courseId: input.courseId } : {}),
    });
    return updated!;
  },

  /** Drop = mark enrollment DROPPED. */
  async drop(id: number) {
    await this.getById(id);
    return enrollmentRepository.update(id, { status: 'DROPPED' });
  },

  /** Transfer = move enrollment to another course within the same term. */
  async transfer(id: number, newCourseId: number) {
    const enrollment = await this.getById(id);
    const course = await courseRepository.findById(newCourseId);
    if (!course) throw ApiError.badRequest('Referenced course does not exist');

    const clash = await enrollmentRepository.findActive(
      enrollment.studentId,
      newCourseId,
      enrollment.semester,
      enrollment.schoolYear,
    );
    if (clash && clash.id !== id) {
      throw ApiError.conflict('Student is already enrolled in the target course for this term');
    }

    return enrollmentRepository.update(id, { courseId: newCourseId, status: 'TRANSFERRED' });
  },

  async listByStudent(studentId: number) {
    return enrollmentRepository.listByStudent(studentId);
  },

  async listByCourse(
    courseId: number,
    opts: { page: number; limit: number; search?: string },
  ) {
    return enrollmentRepository.listByCourse(courseId, {
      search: opts.search,
      limit: opts.limit,
      offset: (opts.page - 1) * opts.limit,
    });
  },

  async remove(id: number) {
    await this.getById(id);
    await enrollmentRepository.softDelete(id);
  },
};
