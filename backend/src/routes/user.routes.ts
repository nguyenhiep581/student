import { Router } from 'express';
import * as ctrl from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.js';
import { uploadAvatar } from '../middleware/upload.js';

const router = Router();

router.use(authenticate);

router.get('/me', ctrl.getProfile);
router.put('/me', ctrl.updateProfile);
router.put('/me/password', ctrl.changePassword);
router.post('/me/avatar', (req, res, next) => {
  uploadAvatar(req, res, (err) => next(err));
}, ctrl.uploadAvatar);

export default router;
