import { z } from 'zod';
export const healthResponseSchema = z.object({ status: z.enum(['ok','error']), service: z.string(), timestamp: z.string().datetime() });
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export * from './ledger.js';
