import { Router } from 'express';
import { uuid } from '@udhaar/contracts';
import { scoped, owner } from '../../middleware/shop.js';
import { history, detail, statement } from './history.service.js';
import { post } from './posting.service.js';
import { summary } from './summary.service.js';

export const ledger = Router({ mergeParams: true });
ledger
  .route('/customers/:customerId/ledger')
  .get(scoped((ctx, r) => history(ctx, r.query, uuid.parse(r.params.customerId))))
  .post(
    scoped(
      (ctx, r) => post(ctx, uuid.parse(r.params.customerId), r.body, r.get('Idempotency-Key')),
      201,
    ),
  );
ledger.get(
  '/customers/:customerId/summary',
  scoped((ctx, r) => summary(ctx, uuid.parse(r.params.customerId))),
);
ledger.get(
  '/customers/:customerId/statement',
  scoped((ctx, r) => {
    owner(ctx);
    return statement(ctx, uuid.parse(r.params.customerId), r.query);
  }),
);
ledger.get(
  '/ledger',
  scoped((ctx, r) => history(ctx, r.query)),
);
ledger.get(
  '/ledger/:entryId',
  scoped((ctx, r) => detail(ctx, uuid.parse(r.params.entryId))),
);
ledger.post(
  '/ledger/:entryId/reverse',
  scoped(
    (ctx, r) => post(ctx, uuid.parse(r.params.entryId), r.body, r.get('Idempotency-Key'), true),
    201,
  ),
);
