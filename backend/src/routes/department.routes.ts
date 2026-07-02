import { Router } from 'express';
import * as ctrl from '../controllers/department.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createDepartmentSchema, updateDepartmentSchema } from '@sms/shared';

const router = Router();

router.use(authenticate);

router.get('/', ctrl.listDepartments);
router.get('/:id', ctrl.getDepartment);
router.post('/', authorize('ADMIN'), validate({ body: createDepartmentSchema }), ctrl.createDepartment);
router.put('/:id', authorize('ADMIN'), validate({ body: updateDepartmentSchema }), ctrl.updateDepartment);
router.delete('/:id', authorize('ADMIN'), ctrl.deleteDepartment);

export default router;
