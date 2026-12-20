import type { Request, RequestHandler } from 'express';
import type pg from 'pg';
import { z } from 'zod';
import { uuid } from '@udhaar/contracts';
import { pool, transaction } from '../db/pool.js';

export class Failure extends Error {
  constructor(
    public status: number,
    code: string,
  ) {
    super(code);
  }
}
export type Scope = { db: pg.PoolClient; shop: string; actor: string; role: string };
export function owner(ctx: Scope) {
  if (ctx.role !== 'OWNER') throw new Failure(403, 'OWNER_REQUIRED');
}
export function found<T>(row: T | undefined): T {
  if (!row) throw new Failure(404, 'NOT_FOUND');
  return row;
}
export function scoped<T>(
  handler: (ctx: Scope, req: Request) => Promise<T>,
  status = 200,
): RequestHandler {
  return async (req, res, next) => {
    try {
      if (!pool) throw new Failure(503, 'DB_UNAVAILABLE');
      const actor = res.locals.user.sub;
      const shop = uuid.parse(req.params.shopId);
      const data = await transaction(
        pool,
        actor,
        shop,
        (db, role) => handler({ db, actor, shop, role: role! }, req),
        req.method === 'GET',
      );
      res.status(status).json({ data });
    } catch (e) {
      next(e);
    }
  };
}

// Keep PostgreSQL timestamps as text in keysets to preserve microseconds.
export function cursor(token: string | undefined, kind: string, value: z.ZodType<string>) {
  if (!token) return [null, null];
  try {
    const raw = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
    const [, key, id] = z.tuple([z.literal(kind), value, uuid]).parse(raw);
    return [key, id];
  } catch {
    throw new Failure(400, 'INVALID_CURSOR');
  }
}
export function paginate<T extends { id: string }>(
  rows: (T & { sort_key: string })[],
  limit: number,
  kind: string,
) {
  const last = rows[limit - 1];
  const nextCursor =
    rows.length > limit
      ? Buffer.from(JSON.stringify([kind, last.sort_key, last.id])).toString('base64url')
      : null;
  return {
    items: rows.slice(0, limit).map(({ sort_key, ...item }) => item as unknown as T),
    nextCursor,
  };
}
export const timeCursor = z
  .string()
  .datetime({ offset: true })
  .refine((s) => !s.startsWith('0000') && Number.isFinite(Date.parse(s)));
