import { Router } from 'express';
import * as ctrl from '../controllers/course.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCourseSchema, updateCourseSchema } from '@sms/shared';

const router = Router();

router.use(authenticate);

router.get('/', ctrl.listCourses);
router.get('/:id', ctrl.getCourse);
router.get('/:id/students', ctrl.getCourseStudents);
router.post('/', authorize('ADMIN'), validate({ body: createCourseSchema }), ctrl.createCourse);
router.put('/:id', authorize('ADMIN'), validate({ body: updateCourseSchema }), ctrl.updateCourse);
router.post('/:id/assign-teacher', authorize('ADMIN'), ctrl.assignTeacher);
router.delete('/:id', authorize('ADMIN'), ctrl.deleteCourse);

export default router;
