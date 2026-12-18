import assert from 'node:assert/strict';
import { app } from './app.js';

const server = app.listen(0);
try {
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}`;
  const live = await fetch(`${base}/api/v1/health/live`);
  assert.equal(live.status, 200);
  assert.equal((await live.json()).status, 'ok');
  const ready = await fetch(`${base}/api/v1/health/ready`);
  assert.equal(ready.status, 503);
  assert.equal((await ready.json()).checks.database, 'not-configured');
  console.log('health live and ready checks passed');
} finally {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

