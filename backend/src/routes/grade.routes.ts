import { Router } from 'express';
import * as ctrl from '../controllers/grade.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createGradeSchema, updateGradeSchema } from '@sms/shared';

const router = Router();

router.use(authenticate);

router.get('/', ctrl.listGrades);
router.get('/:id', ctrl.getGrade);
router.post('/', authorize('ADMIN', 'TEACHER'), validate({ body: createGradeSchema }), ctrl.createGrade);
router.put('/:id', authorize('ADMIN', 'TEACHER'), validate({ body: updateGradeSchema }), ctrl.updateGrade);
router.delete('/:id', authorize('ADMIN'), ctrl.deleteGrade);

export default router;
