import { Router } from 'express';
import * as ctrl from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/stats', ctrl.getStats);
router.get('/charts', ctrl.getCharts);
router.get('/activities', ctrl.getActivities);

export default router;
