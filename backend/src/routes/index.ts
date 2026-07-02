import { Router } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import departmentRoutes from './department.routes.js';
import studentRoutes from './student.routes.js';
import teacherRoutes from './teacher.routes.js';
import courseRoutes from './course.routes.js';
import enrollmentRoutes from './enrollment.routes.js';
import gradeRoutes from './grade.routes.js';
import dashboardRoutes from './dashboard.routes.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Auth
 *   - name: Users
 *   - name: Dashboard
 *   - name: Students
 *   - name: Teachers
 *   - name: Courses
 *   - name: Departments
 *   - name: Enrollments
 *   - name: Grades
 */

router.get('/health', (_req, res) => {
  res.json({ success: true, message: 'OK', data: { status: 'healthy', time: new Date().toISOString() } });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/departments', departmentRoutes);
router.use('/students', studentRoutes);
router.use('/teachers', teacherRoutes);
router.use('/courses', courseRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/grades', gradeRoutes);

export default router;
