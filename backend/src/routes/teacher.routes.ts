import { Router } from 'express';
import * as ctrl from '../controllers/teacher.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createTeacherSchema, updateTeacherSchema } from '@sms/shared';

const router = Router();

router.use(authenticate);

router.get('/', ctrl.listTeachers);
router.get('/:id', ctrl.getTeacher);
router.post('/', authorize('ADMIN'), validate({ body: createTeacherSchema }), ctrl.createTeacher);
router.put('/:id', authorize('ADMIN'), validate({ body: updateTeacherSchema }), ctrl.updateTeacher);
router.delete('/:id', authorize('ADMIN'), ctrl.deleteTeacher);

export default router;
