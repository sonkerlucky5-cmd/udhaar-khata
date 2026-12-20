import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import type { Customer, Entry, Month } from '@udhaar/contracts';
import { transaction } from './pool.js';
import { ipLimit, pool } from '../app.js';
import { accessLimit } from '../modules/auth/routes.js';

export async function ledgerTests(
  admin: pg.Client,
  port: number,
  owner: string,
  staff: string,
  a: string,
  b: string,
  x: string,
) {
  const shop = randomUUID(),
    other = randomUUID();
  const base = 'http://127.0.0.1:' + port + '/api/v1/shops/';
  const sql = admin.query.bind(admin);
  await sql("insert into khata.shops(id,name) values($1,'Test'),($2,'Other')", [shop, other]);
  await sql(
    `insert into khata.shop_members(shop_id,user_id,role) values
    ($1,$3,'OWNER'),($2,$3,'OWNER'),($1,$4,'STAFF')`,
    [shop, other, owner, staff],
  );
  let passed = 0;
  async function resetTestClient() {
    await ipLimit.resetKey('127.0.0.1');
    await accessLimit.resetKey('127.0.0.1');
  }
  await resetTestClient();
  async function call(
    path: string,
    status: number | number[] = 200,
    method = 'GET',
    body?: object,
    token = a,
    key?: string,
    tenant = shop,
  ) {
    const response = await fetch(base + tenant + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token,
        ...(key ? { 'Idempotency-Key': key } : {}),
      },
      body: JSON.stringify(body),
    });
    const json = await response.json();
    assert.ok(response.headers.get('x-request-id'));
    if (response.status >= 400) {
      assert.equal(json.error.requestId, response.headers.get('x-request-id'));
      assert.ok(json.error.code && !JSON.stringify(json).includes(token));
    }
    assert.ok(
      [status].flat().includes(response.status),
      method + ' ' + path + ' got ' + response.status + ' ' + json.error?.code,
    );
    passed++;
    return json.data ?? json.error;
  }
  const create = (name: string, extra: object = {}, status = 201, token = a) =>
    call('/customers', status, 'POST', { name, ...extra }, token);
  const credit = (amountPaise: string, dueDate?: string) => ({ type: 'CREDIT', amountPaise, dueDate });
  const payment = (amountPaise: string) => ({ type: 'PAYMENT', amountPaise });
  const post = (
    id: string,
    body: object,
    status: number | number[] = 201,
    key: string = randomUUID(),
    token = a,
  ) => call('/customers/' + id + '/ledger', status, 'POST', body, token, key);
  const reverse = (
    id: string,
    status = 201,
    token = a,
    key: string = randomUUID(),
    reason = 'Correction',
  ) => call('/ledger/' + id + '/reverse', status, 'POST', { reason }, token, key);
  const summary = (id: string) => call('/customers/' + id + '/summary');
  const zero = await call('/dashboard');
  assert.equal(zero.totalCustomers, 0);
  assert.equal(zero.outstandingPaise, '0');
  assert.equal(zero.trends.length, 6);
  assert.ok(zero.trends.every((m: Month) => m.creditPaise === '0' && m.paymentPaise === '0'));
  await call('/customers', 403, 'GET', undefined, x);
  await call('/customers?cursor=bad', 400);
  await call('/customers?sort=unknown', 400);
  const first = await create(
    'Alpha',
    { phone: '09876543210', address: 'Market', notes: 'Test' },
    201,
    b,
  );
  assert.equal(first.createdBy, staff);
  assert.equal(first.phone, '+919876543210');
  assert.equal((await create('Beta', { phone: '+91 98765 43210' }, 409)).code, 'POSSIBLE_DUPLICATE');
  await create('Beta', { phone: '9876543210', confirmDuplicate: true });
  await create('Alpha', {}, 409);
  await create('Limit', { creditLimitPaise: '10' }, 403, b);
  const path = '/customers/' + first.id;
  await call(path, 403, 'PATCH', { creditLimitPaise: '10' }, b);
  await assert.rejects(
    transaction(pool!, staff, shop, (c) =>
      c.query('update khata.customers set credit_limit_paise=1 where id=$1', [first.id]),
    ),
    { code: '42501' },
  );
  assert.equal((await call(path, 200, 'PATCH', { name: 'Alpha 2' }, b)).name, 'Alpha 2');
  await call(path, 200, 'PATCH', { creditLimitPaise: '10000' });
  assert.equal((await call(path)).creditLimitPaise, '10000');
  assert.equal((await call('/customers?q=ALPHA')).items.length, 1);
  const page = await call('/customers?q=98765&limit=1');
  assert.equal(page.items[0].id, first.id);
  const next = await call('/customers?q=98765&limit=1&cursor=' + page.nextCursor);
  assert.equal(next.items[0].name, 'Beta');
  assert.equal(next.nextCursor, null);
  await call(path, 404, 'GET', undefined, a, undefined, other);
  await call(path + '/archive', 403, 'POST', {}, b);
  await call(path + '/archive', 200, 'POST');
  await post(first.id, credit('1'), 409);
  await call(path, 409, 'PATCH', { name: 'No' });
  await call(path + '/restore', 403, 'POST', {}, b);
  await call(path + '/restore', 200, 'POST');
  await call(path + '/ledger', 400, 'POST', credit('1'));
  for (const amount of ['0', '-1', '2.005', '9223372036854775808'])
    await post(first.id, credit(amount), 400);
  const original = await post(first.id, credit('15050'), 201, randomUUID(), b);
  assert.equal(original.limitWarning, true);
  await call(path + '/archive', 409, 'POST');
  const key = randomUUID();
  const [p1, p2] = await Promise.all([
    post(first.id, payment('5000'), 201, key),
    post(first.id, payment('5000'), 201, key),
  ]);
  assert.deepEqual(p1, p2);
  await post(first.id, payment('4999'), 409, key);
  await post(first.id, payment('5000'), 409, key, b);
  const s = await summary(first.id);
  assert.equal(s.outstandingPaise, '10050');
  assert.equal(s.availablePaise, '0');
  assert.equal(s.utilizationPercent, '100.50');
  await reverse(original.id, 409);
  await reverse(p1.id, 403, b);
  await reverse(p1.id, 400, a, randomUUID(), ' ');
  await call('/ledger/' + p1.id + '/reverse', 404, 'POST', { reason: 'no' }, a, randomUUID(), other);
  const rk = randomUUID();
  const reversed = await reverse(p1.id, 201, a, rk);
  assert.deepEqual(await reverse(p1.id, 201, a, rk), reversed);
  await reverse(p1.id, 409);
  await reverse(reversed.id, 409);
  assert.deepEqual(await post(first.id, payment('5000'), 201, key), p1);
  assert.equal((await summary(first.id)).outstandingPaise, '15050');
  await call(path + '/statement', 403, 'GET', undefined, b);
  await call(path + '/ledger', 200, 'GET', undefined, b);
  await call('/ledger/' + p1.id, 404, 'GET', undefined, a, undefined, other);
  await call('/ledger/' + p1.id, 404, 'DELETE');
  await call('/ledger/' + p1.id, 404, 'PATCH', { amountPaise: '1' });
  const stmt = await call(path + '/statement?limit=1');
  assert.equal(stmt.closingPaise, '15050');
  assert.equal(stmt.paymentPaise, '0');
  assert.equal(stmt.items[0].reversesEntryId, p1.id);
  assert.ok(
    (await call(path + '/ledger?cursor=' + stmt.nextCursor)).items.some(
      (e: Entry) => e.reversedBy === owner,
    ),
  );
  const dash = await call('/dashboard', 200, 'GET', undefined, b);
  assert.equal(dash.todayCreditPaise, '15050');
  assert.equal(dash.todayPaymentPaise, '0');
  assert.equal(dash.monthlyPaymentPaise, '0');
  assert.equal(dash.activeCustomers, 2);
  assert.equal(dash.outstandingCustomers, 1);
  assert.equal(dash.recentTransactions[0].type, 'REVERSAL');
  await resetTestClient();

  const { today, dates, midnight, month } = (
    await sql(`select day::text today,
    array(select (day-n)::text from unnest(array[0,1,7,8,30,31,60,61,90,91]) n) dates,
    date_trunc('month',day::timestamp) at time zone 'Asia/Kolkata' midnight,
    to_char(day,'YYYY-MM') as month from (select (now() at time zone 'Asia/Kolkata')::date as day) t`)
  ).rows[0];
  const fifo = (await create('FIFO')).id;
  const C = await post(fifo, credit('200000'));
  const B = await post(fifo, credit('300000', dates[2]));
  const A = await post(fifo, credit('500000', dates[9]));
  const receipt = await post(fifo, payment('600000'), 201, randomUUID(), b);
  const list = (await call('/customers/' + fifo + '/ledger')).items as Entry[];
  assert.deepEqual(
    [A, B, C].map((t) => list.find((e) => e.id === t.id)?.remainingPaise),
    ['0', '200000', '200000'],
  );
  const allocations = (await call('/ledger/' + receipt.id)).allocations;
  assert.equal(allocations.length, 2);
  const f = await summary(fifo);
  assert.equal(f.outstandingPaise, '400000');
  assert.equal(f.earliestUnpaidDueDate, dates[2]);
  assert.equal(f.daysOverdue, 7);
  assert.equal(f.overduePaise, '200000');
  assert.equal((await call('/dashboard/overdue')).items[0].overduePaise, '200000');
  assert.equal((await call('/dashboard/top-customers'))[0].id, fifo);
  assert.equal((await call('/customers?balance=overdue&sort=balance')).items.length, 1);
  assert.equal((await call('/dashboard/recent-transactions?limit=1')).items[0].id, receipt.id);
  await reverse(receipt.id);
  assert.equal((await summary(fifo)).overduePaise, '800000');
  const aging = (await create('Aging')).id;
  for (const day of [...dates, undefined]) await post(aging, credit('100', day));
  assert.deepEqual((await summary(aging)).aging, {
    notYetDue: '100',
    days1to7: '200',
    days8to30: '200',
    days31to60: '200',
    days61to90: '200',
    days91Plus: '100',
    undated: '100',
  });

  const race = (await create('Race')).id;
  await post(race, credit('100000'));
  const responses = await Promise.all(
    [a, b].map((token) => post(race, payment('70000'), [201, 409], randomUUID(), token)),
  );
  assert.equal(responses.filter((r) => r.id).length, 1);
  assert.equal(responses.find((r) => r.code).code, 'INSUFFICIENT_BALANCE');
  assert.equal((await summary(race)).outstandingPaise, '30000');
  console.log('Concurrent payments: 201 + 409, final 30000 paise');
  await sql(`create function public.reject_audit() returns trigger language plpgsql as $$
    begin raise exception 'synthetic audit failure'; end $$;
    create trigger test_audit_failure before insert on khata.audit_logs for each row execute function public.reject_audit()`);
  try {
    await post(race, payment('10'), 500);
  } finally {
    await sql('drop trigger test_audit_failure on khata.audit_logs');
  }
  assert.equal((await summary(race)).outstandingPaise, '30000');
  assert.equal(
    (await sql('select sum(amount_paise) n from khata.payment_allocations where customer_id=$1', [race]))
      .rows[0].n,
    '70000',
  );
  const boundary = (await create('Boundary')).id;
  await post(boundary, { ...credit('17'), occurredAt: new Date(midnight.getTime() - 1).toISOString() });
  await post(boundary, { ...credit('19'), occurredAt: midnight.toISOString() });
  const period = await call('/customers/' + boundary + '/statement?from=' + month + '-01&to=' + today);
  assert.equal(period.openingPaise, '17');
  assert.equal(period.creditPaise, '19');
  assert.equal(period.closingPaise, '36');
  assert.equal(period.items.length, 1);
  const months = await call('/dashboard/trends');
  assert.equal(months[4].creditPaise, '17');
  assert.equal(months[5].month, month);
  const big = (await create('Large')).id;
  await post(big, credit('9223372036854775807'));
  await post(big, credit('1'), 409);
  assert.equal((await summary(big)).outstandingPaise, '9223372036854775807');
  const final = await call('/dashboard');
  assert.equal(
    final.outstandingPaise,
    String(9223372036854775807n + 15050n + 1000000n + 1100n + 30000n + 36n),
  );
  assert.equal(final.overduePaise, '800900');
  assert.equal(final.topCustomers.length, 5);
  assert.equal((await call('/ledger?q=Large&type=CREDIT')).items.length, 1);
  assert.ok(final.topCustomers.every((c: Customer) => typeof c.outstandingPaise === 'string'));
  await resetTestClient();
  const tie = (await create('Same instant')).id;
  const sharedTime = midnight.toISOString();
  const identical = { ...credit('500', today), occurredAt: sharedTime };
  const tied = [(await post(tie, identical)).id, (await post(tie, identical)).id].sort();
  const paid = await post(tie, payment('300'));
  const allocationsOf = async () => (await call('/ledger/' + paid.id)).allocations;
  assert.deepEqual(await allocationsOf(), [
    { creditId: tied[0], paymentId: paid.id, amountPaise: '300' },
  ]);
  const endpoint = '/customers/' + tie + '/ledger?type=CREDIT&limit=1';
  const left = await call(endpoint);
  const right = await call(endpoint + '&cursor=' + left.nextCursor);
  assert.deepEqual([left.items[0].id, right.items[0].id], [tied[1], tied[0]]);
  await assert.rejects(
    transaction(pool!, owner, shop, (c) =>
      c.query(
        `insert into khata.ledger_entries(shop_id,customer_id,type,amount_paise,created_by,idempotency_key,reverses_entry_id)
     values($1,$2,'REVERSAL',500,$3,$4,$5)`,
        [shop, tie, owner, randomUUID(), tied[0]],
      ),
    ),
    { code: '23514' },
  );
  await reverse(tied[0]);
  assert.equal((await summary(tie)).outstandingPaise, '200');
  assert.deepEqual(await allocationsOf(), [
    { creditId: tied[1], paymentId: paid.id, amountPaise: '300' },
  ]);
  const settled = await post(tie, payment('200'));
  await call('/customers/' + tie + '/archive', 200, 'POST');
  assert.equal((await call('/customers/' + tie + '/ledger')).items.length, 5);
  await reverse(settled.id, 409);
  await call('/customers/' + tie + '/restore', 200, 'POST');
  const newest = await call('/customers?sort=newest&limit=1');
  assert.equal(newest.items[0].id, tie);
  assert.notEqual(
    (await call('/customers?sort=newest&limit=1&cursor=' + newest.nextCursor)).items[0].id,
    tie,
  );
  assert.equal(
    (await sql('select count(*) from khata.audit_logs where shop_id=$1 and entity_id=$2', [shop, p1.id]))
      .rows[0].count,
    '1',
  );
  const actions = (
    await sql('select distinct action from khata.audit_logs where shop_id=$1', [shop])
  ).rows.map((r) => r.action);
  assert.deepEqual(
    actions.sort(),
    [
      'CUSTOMER_CREATED',
      'CUSTOMER_UPDATED',
      'CUSTOMER_ARCHIVED',
      'CUSTOMER_RESTORED',
      'CREDIT_RECORDED',
      'PAYMENT_RECORDED',
      'TRANSACTION_REVERSED',
      'CREDIT_LIMIT_CHANGED',
    ].sort(),
  );
  await sql('update khata.shop_members set active=false where user_id=$1 and shop_id=$2', [staff, shop]);
  await post(first.id, credit('1'), 403, randomUUID(), b);
  await call('/ledger', 403, 'GET', undefined, b);
  console.log(passed, 'ledger HTTP assertions passed, all 8 audit events checked');
  if (process.env.LEDGER_BROWSER === '1') {
    await resetTestClient();
    await sql("insert into khata.shop_members(shop_id,user_id,role) values($1,$2,'STAFF')", [
      other,
      staff,
    ]);
    const test = await import(new URL('../../../frontend/tests/ledger.mjs', import.meta.url).href);
    await test.ledgerBrowser({ port, shop: other, owner, staff, a, b });
  }
}
