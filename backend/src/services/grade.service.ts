import { gradeRepository, type GradeQuery } from '../repositories/grade.repository.js';
import { enrollmentRepository } from '../repositories/enrollment.repository.js';
import { studentRepository } from '../repositories/student.repository.js';
import { ApiError } from '../utils/ApiError.js';
import { computeGrade, computeGpa, type ComputedGrade } from '@sms/shared';
import type { CreateGradeInput, UpdateGradeInput } from '@sms/shared';

export const gradeService = {
  async list(query: GradeQuery) {
    return gradeRepository.findMany(query);
  },

  async getById(id: number) {
    const row = await gradeRepository.findById(id);
    if (!row) throw ApiError.notFound('Grade not found');
    return row;
  },

  /** Compute + persist a grade row for an enrollment, then refresh student GPA. */
  async create(input: CreateGradeInput) {
    const enrollment = await enrollmentRepository.findById(input.enrollmentId);
    if (!enrollment) throw ApiError.badRequest('Referenced enrollment does not exist');

    const existing = await gradeRepository.findByEnrollment(input.enrollmentId);
    if (existing) throw ApiError.conflict('A grade already exists for this enrollment');

    const computed = computeGrade({
      midterm: input.midterm,
      final: input.final,
      assignment: input.assignment,
    });

    const grade = await gradeRepository.create({
      enrollmentId: input.enrollmentId,
      midterm: input.midterm,
      final: input.final,
      assignment: input.assignment,
      average: computed.average,
      letterGrade: computed.letter,
    });

    await this.refreshStudentGpa(enrollment.studentId);
    return grade;
  },

  async update(id: number, input: UpdateGradeInput) {
    const existing = await this.getById(id);

    const midterm = input.midterm ?? existing.midterm;
    const final = input.final ?? existing.final;
    const assignment = input.assignment ?? existing.assignment;
    const computed: ComputedGrade = computeGrade({ midterm, final, assignment });

    const updated = await gradeRepository.update(id, {
      ...(input.midterm !== undefined ? { midterm: input.midterm } : {}),
      ...(input.final !== undefined ? { final: input.final } : {}),
      ...(input.assignment !== undefined ? { assignment: input.assignment } : {}),
      average: computed.average,
      letterGrade: computed.letter,
    });

    const enrollment = await enrollmentRepository.findById(existing.enrollmentId);
    if (enrollment) await this.refreshStudentGpa(enrollment.studentId);

    return updated!;
  },

  /** Recompute a student's cumulative GPA from all their graded enrollments. */
  async refreshStudentGpa(studentId: number) {
    const rows = await gradeRepository.gradedRowsForStudent(studentId);
    const gpa = computeGpa(
      rows.map((r) => ({ letter: r.letter as 'A' | 'B' | 'C' | 'D' | 'F', credit: r.credit })),
    );
    await studentRepository.updateGpa(studentId, gpa);
    return gpa;
  },

  async remove(id: number) {
    const existing = await this.getById(id);
    const enrollment = await enrollmentRepository.findById(existing.enrollmentId);
    await gradeRepository.delete(id);
    if (enrollment) await this.refreshStudentGpa(enrollment.studentId);
  },
};
