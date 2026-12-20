import {app,logger,pool} from './app.js';import {env} from './config/env.js';
const server=app.listen(env.PORT,()=>logger.info({port:env.PORT},'API listening'));
for(const signal of ['SIGINT','SIGTERM'] as const)process.on(signal,()=>server.close(async()=>{await pool?.end();logger.info('API stopped');process.exit(0)}));
