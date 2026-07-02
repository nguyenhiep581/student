import { Router } from 'express';
import * as ctrl from '../controllers/enrollment.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createEnrollmentSchema, updateEnrollmentSchema } from '@sms/shared';

const router = Router();

router.use(authenticate);

router.get('/', ctrl.listEnrollments);
router.get('/:id', ctrl.getEnrollment);
router.post('/', authorize('ADMIN', 'TEACHER'), validate({ body: createEnrollmentSchema }), ctrl.createEnrollment);
router.put('/:id', authorize('ADMIN', 'TEACHER'), validate({ body: updateEnrollmentSchema }), ctrl.updateEnrollment);
router.delete('/:id', authorize('ADMIN', 'TEACHER'), ctrl.deleteEnrollment);
router.post('/:id/drop', authorize('ADMIN', 'TEACHER'), ctrl.dropEnrollment);
router.post('/:id/transfer', authorize('ADMIN', 'TEACHER'), ctrl.transferEnrollment);

export default router;
