import { Router } from 'express';
import { scoped } from '../../middleware/shop.js';
import { dashboardSummary, trends, top, overdue, recent } from './dashboard.service.js';

export const dashboard = Router({ mergeParams: true });
dashboard.get('/dashboard', scoped(dashboardSummary));
dashboard.get(
  '/dashboard/trends',
  scoped(async (ctx) => (await trends(ctx)).trends),
);
dashboard.get(
  '/dashboard/top-customers',
  scoped(async (ctx) => (await top(ctx)).items),
);
dashboard.get(
  '/dashboard/overdue',
  scoped((ctx, r) => overdue(ctx, r.query)),
);
dashboard.get(
  '/dashboard/recent-transactions',
  scoped((ctx, r) => recent(ctx, r.query)),
);
