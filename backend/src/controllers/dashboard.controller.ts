import type { Request, Response } from 'express';
import { dashboardService } from '../services/dashboard.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getStats = asyncHandler(async (_req: Request, res: Response) => {
  const data = await dashboardService.stats();
  return sendSuccess(res, { message: 'Dashboard stats', data });
});

export const getCharts = asyncHandler(async (_req: Request, res: Response) => {
  const data = await dashboardService.charts();
  return sendSuccess(res, { message: 'Dashboard charts', data });
});

export const getActivities = asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 10;
  const data = await dashboardService.activities(limit);
  return sendSuccess(res, { message: 'Recent activities', data });
});
