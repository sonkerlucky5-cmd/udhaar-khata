import 'dotenv/config';
import { z } from 'zod';
const schema=z.object({SUPABASE_URL:z.string().url().refine(v=>/^https:\/\/[^/?#@]+$/.test(v)||/^http:\/\/(localhost|127\.0\.0\.1):[0-9]+$/.test(v)).optional(),INVITE_HOURS:z.coerce.number().int().min(1).max(720).default(48),DATABASE_URL:z.string().url().regex(/^postgres(ql)?:/).optional(),DB_POOL_SIZE:z.coerce.number().int().min(1).max(50).default(5),NODE_ENV:z.enum(['development','test','production']).default('development'),PORT:z.coerce.number().int().min(1).max(65535).default(4000),FRONTEND_ORIGIN:z.string().url().default('http://localhost:3000'),LOG_LEVEL:z.enum(['fatal','error','warn','info','debug','trace','silent']).default('info')});
export const env=schema.parse(process.env);

