import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthProvider } from '@/hooks/use-auth';
import { queryClient } from '@/lib/query-client';
import { Toaster } from '@/components/ui/sonner';
import { ProtectedRoute, RoleRoute } from '@/components/route-guards';
import { AppLayout } from '@/layouts/app-layout';
import { LoginPage } from '@/pages/login';
import { DashboardPage } from '@/pages/dashboard';
import { StudentsPage } from '@/pages/students';
import { StudentDetailPage } from '@/pages/student-detail';
import { TeachersPage } from '@/pages/teachers';
import { CoursesPage } from '@/pages/courses';
import { DepartmentsPage } from '@/pages/departments';
import { EnrollmentsPage } from '@/pages/enrollments';
import { GradesPage } from '@/pages/grades';
import { SettingsPage } from '@/pages/settings';
import { ProfilePage } from '@/pages/profile';
import { NotFoundPage } from '@/pages/not-found';

export default function App() {
  return (
    <ThemeProvider defaultTheme="system">
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="students" element={<StudentsPage />} />
                <Route path="students/:id" element={<StudentDetailPage />} />
                <Route path="teachers" element={<TeachersPage />} />
                <Route path="courses" element={<CoursesPage />} />
                <Route
                  path="departments"
                  element={
                    <RoleRoute roles={['ADMIN']}>
                      <DepartmentsPage />
                    </RoleRoute>
                  }
                />
                <Route path="enrollments" element={<EnrollmentsPage />} />
                <Route
                  path="grades"
                  element={
                    <RoleRoute roles={['ADMIN', 'TEACHER']}>
                      <GradesPage />
                    </RoleRoute>
                  }
                />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
              <Route path="/404" element={<NotFoundPage />} />
              <Route path="*" element={<Navigate to="/404" replace />} />
            </Routes>
            <Toaster />
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
