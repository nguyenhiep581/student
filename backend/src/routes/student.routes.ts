import { Router } from 'express';
import * as ctrl from '../controllers/student.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadCsv } from '../middleware/upload.js';
import { createStudentSchema, updateStudentSchema, bulkDeleteSchema } from '@sms/shared';

const router = Router();

router.use(authenticate);

router.get('/', ctrl.listStudents);
router.get('/export', ctrl.exportStudents);
router.post(
  '/import',
  authorize('ADMIN'),
  (req, res, next) => {
    uploadCsv(req, res, next);
  },
  ctrl.importStudents,
);
router.post('/bulk-delete', authorize('ADMIN'), validate({ body: bulkDeleteSchema }), ctrl.bulkDeleteStudents);
router.get('/:id', ctrl.getStudent);
router.post('/', authorize('ADMIN', 'TEACHER'), validate({ body: createStudentSchema }), ctrl.createStudent);
router.put('/:id', authorize('ADMIN', 'TEACHER'), validate({ body: updateStudentSchema }), ctrl.updateStudent);
router.delete('/:id', authorize('ADMIN'), ctrl.deleteStudent);
router.post('/:id/restore', authorize('ADMIN'), ctrl.restoreStudent);

export default router;
