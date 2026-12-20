import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { pinoHttp } from 'pino-http';
import pino from 'pino';
import { env } from './config/env.js';
import { pool, readiness } from './db/pool.js';
import { access, errors } from './modules/auth/routes.js';
import { customers } from './modules/customers/customer.routes.js';
import { ledger } from './modules/ledger/ledger.routes.js';
import { dashboard } from './modules/dashboard/dashboard.routes.js';
import { Failure } from './middleware/shop.js';
export { pool };
export const logger = pino({
  level: env.LOG_LEVEL,
  redact: ['req.headers.authorization', 'req.headers.cookie'],
});
export const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_ORIGIN, credentials: true, exposedHeaders: ['X-Request-Id'] }));
app.use(
  pinoHttp({
    logger,
    genReqId: (_, res) => {
      const id = randomUUID();
      res.setHeader('X-Request-Id', id);
      return id;
    },
    serializers: {
      req: (r) => ({ method: r.method, id: r.id }),
      res: (r) => ({ statusCode: r.statusCode }),
    },
  }),
);
app.use(express.json({ limit: '1mb' }));
export const ipLimit = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => next(new Failure(429, 'RATE_LIMITED')),
});
app.use('/api/', ipLimit);
app.get('/api/v1/health/live', (_req, res) =>
  res.json({ status: 'ok', service: 'udhaar-api', timestamp: new Date().toISOString() }),
);
app.get('/api/v1/health/ready', async (_req, res) => {
  const database = await readiness();
  const ok = database === 'ok';
  res
    .status(ok ? 200 : 503)
    .json({
      status: ok ? 'ok' : 'error',
      service: 'udhaar-api',
      timestamp: new Date().toISOString(),
      checks: { process: 'ok', database },
    });
});
// access verifies the token before any shop router runs.
app.use('/api/v1', access);
app.use('/api/v1/shops/:shopId', customers, ledger, dashboard);
app.use((_req, _res, next) => next(new Failure(404, 'NOT_FOUND')));
app.use(errors);
