import { Router } from 'express';
import { uuid } from '@udhaar/contracts';
import { scoped } from '../../middleware/shop.js';
import { archive, listCustomers, profile, saveCustomer } from './customer.service.js';

export const customers = Router({ mergeParams: true });
customers
  .route('/customers')
  .get(scoped((ctx, r) => listCustomers(ctx, r.query)))
  .post(scoped((ctx, r) => saveCustomer(ctx, r.body), 201));
customers
  .route('/customers/:customerId')
  .get(scoped((ctx, r) => profile(ctx, uuid.parse(r.params.customerId))))
  .patch(scoped((ctx, r) => saveCustomer(ctx, r.body, r.params.customerId)));
customers.post(
  '/customers/:customerId/archive',
  scoped((ctx, r) => archive(ctx, uuid.parse(r.params.customerId), false)),
);
customers.post(
  '/customers/:customerId/restore',
  scoped((ctx, r) => archive(ctx, uuid.parse(r.params.customerId), true)),
);
