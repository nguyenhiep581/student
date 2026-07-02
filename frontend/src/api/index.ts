import { api, apiGet, apiPost, apiPut, apiDelete, tokenStore } from '@/lib/api-client';
import type { AuthResponse, AuthUser, PaginationMeta } from '@sms/shared';
import type {
  Student,
  Teacher,
  Department,
  Course,
  Enrollment,
  Grade,
  DashboardStats,
  DashboardCharts,
  Activity,
} from '@/types';

/* ------------------------------------------------------------------ */
/* List response shape                                                 */
/* ------------------------------------------------------------------ */
export interface ListResponse<T> {
  rows: T[];
  pagination: PaginationMeta;
}

async function listRequest<T>(url: string): Promise<ListResponse<T>> {
  const res = await api.get(url);
  return { rows: res.data.data, pagination: res.data.pagination };
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */
export const authApi = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const data = await apiPost<AuthResponse>('/auth/login', { email, password });
    tokenStore.set(data.tokens);
    return data;
  },
  logout: async () => {
    try {
      await apiPost('/auth/logout');
    } finally {
      tokenStore.clear();
    }
  },
  me: () => apiGet<AuthUser>('/auth/me'),
};

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */
export const dashboardApi = {
  stats: () => apiGet<DashboardStats>('/dashboard/stats'),
  charts: () => apiGet<DashboardCharts>('/dashboard/charts'),
  activities: (limit = 10) => apiGet<Activity[]>(`/dashboard/activities?limit=${limit}`),
};

/* ------------------------------------------------------------------ */
/* Departments                                                         */
/* ------------------------------------------------------------------ */
export const departmentApi = {
  list: (query: string) => listRequest<Department>(`/departments${query}`),
  get: (id: number) => apiGet<Department>(`/departments/${id}`),
  create: (body: Partial<Department>) => apiPost<Department>('/departments', body),
  update: (id: number, body: Partial<Department>) => apiPut<Department>(`/departments/${id}`, body),
  remove: (id: number) => apiDelete<null>(`/departments/${id}`),
  /** Convenience: fetch all departments (no pagination) for dropdowns. */
  all: () => apiGet<Department[]>('/departments?limit=100'),
};

/* ------------------------------------------------------------------ */
/* Students                                                            */
/* ------------------------------------------------------------------ */
export const studentApi = {
  list: (query: string) => listRequest<Student>(`/students${query}`),
  get: (id: number) => apiGet<Student>(`/students/${id}`),
  create: (body: Record<string, unknown>) => apiPost<Student>('/students', body),
  update: (id: number, body: Record<string, unknown>) => apiPut<Student>(`/students/${id}`, body),
  remove: (id: number) => apiDelete<null>(`/students/${id}`),
  restore: (id: number) => apiPost<Student>(`/students/${id}/restore`),
  bulkDelete: (ids: number[]) => apiPost<{ count: number }>('/students/bulk-delete', { ids }),
  exportUrl: () => '/students/export',
  importCsv: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api
      .post('/students/import', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data.data as { created: number; failed: number; errors: Array<{ row: number; message: string }> });
  },
};

/* ------------------------------------------------------------------ */
/* Teachers                                                            */
/* ------------------------------------------------------------------ */
export const teacherApi = {
  list: (query: string) => listRequest<Teacher>(`/teachers${query}`),
  get: (id: number) => apiGet<Teacher>(`/teachers/${id}`),
  create: (body: Record<string, unknown>) => apiPost<Teacher>('/teachers', body),
  update: (id: number, body: Record<string, unknown>) => apiPut<Teacher>(`/teachers/${id}`, body),
  remove: (id: number) => apiDelete<null>(`/teachers/${id}`),
  all: () => apiGet<Teacher[]>('/teachers?limit=100'),
};

/* ------------------------------------------------------------------ */
/* Courses                                                             */
/* ------------------------------------------------------------------ */
export const courseApi = {
  list: (query: string) => listRequest<Course>(`/courses${query}`),
  get: (id: number) => apiGet<Course>(`/courses/${id}`),
  create: (body: Record<string, unknown>) => apiPost<Course>('/courses', body),
  update: (id: number, body: Record<string, unknown>) => apiPut<Course>(`/courses/${id}`, body),
  remove: (id: number) => apiDelete<null>(`/courses/${id}`),
  assignTeacher: (id: number, teacherId: number | null) =>
    apiPost<Course>(`/courses/${id}/assign-teacher`, { teacherId }),
  students: (id: number, query: string) => listRequest<Enrollment>(`/courses/${id}/students${query}`),
  all: () => apiGet<Course[]>('/courses?limit=100'),
};

/* ------------------------------------------------------------------ */
/* Enrollments                                                         */
/* ------------------------------------------------------------------ */
export const enrollmentApi = {
  list: (query: string) => listRequest<Enrollment>(`/enrollments${query}`),
  create: (body: Record<string, unknown>) => apiPost<Enrollment>('/enrollments', body),
  update: (id: number, body: Record<string, unknown>) => apiPut<Enrollment>(`/enrollments/${id}`, body),
  remove: (id: number) => apiDelete<null>(`/enrollments/${id}`),
  drop: (id: number) => apiPost<Enrollment>(`/enrollments/${id}/drop`),
  transfer: (id: number, courseId: number) => apiPost<Enrollment>(`/enrollments/${id}/transfer`, { courseId }),
};

/* ------------------------------------------------------------------ */
/* Grades                                                              */
/* ------------------------------------------------------------------ */
export const gradeApi = {
  list: (query: string) => listRequest<Grade>(`/grades${query}`),
  create: (body: Record<string, unknown>) => apiPost<Grade>('/grades', body),
  update: (id: number, body: Record<string, unknown>) => apiPut<Grade>(`/grades/${id}`, body),
  remove: (id: number) => apiDelete<null>(`/grades/${id}`),
};

/* ------------------------------------------------------------------ */
/* Users (profile)                                                     */
/* ------------------------------------------------------------------ */
export const userApi = {
  me: () => apiGet<AuthUser>('/users/me'),
  update: (body: { firstName?: string; lastName?: string }) => apiPut<AuthUser>('/users/me', body),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    apiPut<null>('/users/me/password', body),
  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append('avatar', file);
    return api
      .post('/users/me/avatar', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data.data as AuthUser);
  },
};
