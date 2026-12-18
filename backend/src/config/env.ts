import 'dotenv/config';
import { z } from 'zod';
const schema=z.object({NODE_ENV:z.enum(['development','test','production']).default('development'),PORT:z.coerce.number().int().min(1).max(65535).default(4000),FRONTEND_ORIGIN:z.string().url().default('http://localhost:3000'),LOG_LEVEL:z.enum(['fatal','error','warn','info','debug','trace','silent']).default('info')});
export const env=schema.parse(process.env);

