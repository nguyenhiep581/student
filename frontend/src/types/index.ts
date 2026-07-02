/** Frontend entity types mirroring the backend response shapes. */

export interface Student {
  id: number;
  studentCode: string;
  firstName: string;
  lastName: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  dateOfBirth: string;
  email: string;
  phone: string | null;
  address: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'SUSPENDED';
  departmentId: number;
  departmentName?: string;
  departmentDescription?: string;
  avatarUrl: string | null;
  gpa: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Teacher {
  id: number;
  teacherCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  departmentId: number;
  departmentName?: string;
  createdAt: string;
}

export interface Department {
  id: number;
  name: string;
  description: string;
  createdAt: string;
}

export interface Course {
  id: number;
  courseCode: string;
  name: string;
  credit: number;
  departmentId: number;
  teacherId: number | null;
  departmentName?: string;
  teacherName?: string | null;
  teacherEmail?: string;
  createdAt: string;
}

export interface Enrollment {
  id: number;
  studentId: number;
  courseId: number;
  semester: string;
  schoolYear: string;
  status: 'ENROLLED' | 'COMPLETED' | 'DROPPED' | 'TRANSFERRED';
  studentCode?: string;
  studentName?: string;
  studentEmail?: string;
  courseCode?: string;
  courseName?: string;
  credit?: number;
  gradeAverage?: number | null;
  gradeLetter?: 'A' | 'B' | 'C' | 'D' | 'F' | null;
  createdAt: string;
}

export interface Grade {
  id: number;
  enrollmentId: number;
  midterm: number;
  final: number;
  assignment: number;
  average: number;
  letterGrade: 'A' | 'B' | 'C' | 'D' | 'F';
  studentId?: number;
  studentCode?: string;
  studentName?: string;
  courseId?: number;
  courseCode?: string;
  courseName?: string;
  credit?: number;
  semester?: string;
  schoolYear?: string;
  createdAt: string;
}

export interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalDepartments: number;
  totalEnrollments: number;
  latestStudents: Array<{
    id: number;
    studentCode: string;
    firstName: string;
    lastName: string;
    email: string;
    status: string;
    createdAt: string;
  }>;
}

export interface DashboardCharts {
  studentsByDepartment: Array<{ name: string; count: number }>;
  enrollmentTrend: Array<{ name: string; count: number }>;
  gpaDistribution: Array<{ label: string; count: number }>;
  averageGrade: number;
}

export interface Activity {
  id: number;
  action: string;
  entity: string;
  entityId: number | null;
  description: string | null;
  createdAt: string;
}
