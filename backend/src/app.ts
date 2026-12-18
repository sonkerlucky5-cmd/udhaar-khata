import express from 'express';import cors from 'cors';import helmet from 'helmet';import rateLimit from 'express-rate-limit';import { pinoHttp } from 'pino-http';import pino from 'pino';import {env} from './config/env.js';
export const logger=pino({level:env.LOG_LEVEL,redact:['req.headers.authorization','req.headers.cookie']});
export const app=express();app.disable('x-powered-by');app.use(helmet());app.use(cors({origin:env.FRONTEND_ORIGIN,credentials:true}));app.use(express.json({limit:'1mb'}));app.use(pinoHttp({logger}));app.use('/api/',rateLimit({windowMs:60_000,limit:120,standardHeaders:true,legacyHeaders:false}));
app.get('/api/v1/health/live',(_req,res)=>res.json({status:'ok',service:'udhaar-api',timestamp:new Date().toISOString()}));
app.get('/api/v1/health/ready',(_req,res)=>res.status(503).json({status:'error',service:'udhaar-api',timestamp:new Date().toISOString(),checks:{process:'ok',database:'not-configured'}}));
app.use((req,res)=>res.status(404).json({error:{code:'NOT_FOUND',message:`Route ${req.method} ${req.path} not found`}}));
app.use((err:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{logger.error({err},'Unhandled request error');res.status(500).json({error:{code:'INTERNAL_ERROR',message:'Unexpected server error'}})});


