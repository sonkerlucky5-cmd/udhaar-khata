import {Failure} from '../../middleware/shop.js';
import {Router, type RequestHandler, type ErrorRequestHandler} from 'express';
import {createRemoteJWKSet,jwtVerify} from 'jose';
import {randomBytes,createHash} from 'node:crypto';
import {z} from 'zod';
import {rateLimit} from 'express-rate-limit';
import {env} from '../../config/env.js';
import {pool,transaction} from '../../db/pool.js';

const issuer=env.SUPABASE_URL+'/auth/v1';
const keys=env.SUPABASE_URL && createRemoteJWKSet(new URL(issuer+'/.well-known/jwks.json'));
const uuid=z.string().uuid();
const label=z.object({name:z.string().trim().min(1).max(100)}).strict();
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
export const access=Router();

const authenticate:RequestHandler=async(req,res,next)=>{
 res.set('Cache-Control','no-store');
 const token=/^Bearer ([\w.-]+)$/i.exec(req.headers.authorization||'')?.[1];
 if(!token)return next(new Failure(401,'SESSION_REQUIRED'));
 if(!keys)return next(new Failure(503,'AUTH_UNAVAILABLE'));
 try{
 const {payload}=await jwtVerify(token,keys,{issuer,audience:'authenticated',algorithms:['ES256','RS256'],requiredClaims:['exp','sub','iat']});
 res.locals.user=z.object({sub:uuid,email:z.string().email(),role:z.literal('authenticated'),is_anonymous:z.literal(false).optional()}).parse(payload);
 next();
 }catch(e){
 const unavailable=e instanceof TypeError || (e as {code?:string}).code==='ERR_JWKS_TIMEOUT';
 next(new Failure(unavailable?503:401,unavailable?'AUTH_UNAVAILABLE':'INVALID_SESSION'));
 }
};
export const accessLimit=rateLimit({windowMs:60000,limit:60,legacyHeaders:false,standardHeaders:true,
 handler:(_req,_res,next)=>next(new Failure(429,'RATE_LIMITED'))});
access.use(accessLimit,authenticate);
access.get('/auth/me',(_req,res)=>res.json({data:{id:res.locals.user.sub,email:res.locals.user.email}}));

type Action='list'|'create'|'accept'|'detail'|'members'|'invites'|'SHOP_UPDATED'|'INVITED'|'CANCELLED'|'ROLE_CHANGED'|'REVOKED';
function route(action:Action):RequestHandler{
 return async(req,res,next)=>{
 try{
 if(!pool)throw new Failure(503,'DB_UNAVAILABLE');
 const shop=req.params.shopId===undefined?null:uuid.parse(req.params.shopId);
 const data=await transaction(pool,res.locals.user.sub,shop,async(c,role)=>{
 const query=async(sql:string,args:unknown[]=[]) => (await c.query(sql,args)).rows;
 if(action==='list')return query('select * from khata.my_shops()');
 if(action==='create')return (await query('select khata.onboard($1) id',[label.parse(req.body).name]))[0];
 if(action==='accept'){
 const {token}=z.object({token:z.string().regex(/^[A-Za-z0-9_-]{43}$/)}).strict().parse(req.body);
 return (await query('select khata.accept_invite($1) id',[hash(token)]))[0];
 }
 if(action==='detail')return {...(await query('select id,name,timezone from khata.shops where id=$1',[shop]))[0],role};
 if(role!=='OWNER')throw new Failure(403,'OWNER_REQUIRED');
 if(action==='members')return query('select id,user_id,role,active from khata.shop_members where shop_id=$1 order by created_at,id',[shop]);
 if(action==='invites')return query('select id,email,expires_at,accepted_at,cancelled_at from khata.shop_invitations where shop_id=$1 order by created_at desc',[shop]);
 const id=req.params.id?uuid.parse(req.params.id):null;
 let value:string|null=null,token:string|null=null;
 if(action==='INVITED'){
 value=z.object({email:z.string().trim().email().max(254)}).strict().parse(req.body).email.toLowerCase();
 token=randomBytes(32).toString('base64url');
 }
 if(action==='SHOP_UPDATED')value=label.parse(req.body).name;
 if(action==='ROLE_CHANGED')value=z.object({role:z.enum(['OWNER','STAFF'])}).strict().parse(req.body).role;
 const row=(await query('select khata.manage($1,$2,$3,$4,$5,$6) id',[shop,action,id,value,token&&hash(token),env.INVITE_HOURS]))[0];
 return token?{...row,token}:row;
 });
 res.status(req.method==='POST'&&action!=='accept'?201:200).json({data});
 }catch(e){next(e)}
 };
}
access.route('/shops').get(route('list')).post(route('create'));
access.route('/shops/:shopId').get(route('detail')).patch(route('SHOP_UPDATED'));
access.get('/shops/:shopId/members',route('members'));
access.route('/shops/:shopId/members/:id').patch(route('ROLE_CHANGED')).delete(route('REVOKED'));
access.route('/shops/:shopId/invitations').get(route('invites')).post(route('INVITED'));
access.delete('/shops/:shopId/invitations/:id',route('CANCELLED'));
access.post('/invitations/accept',route('accept'));

export const errors:ErrorRequestHandler=(err,_req,res,_next)=>{
 const status=err instanceof Failure?err.status:err instanceof z.ZodError||err.status===400?400:
 err.message==='Inactive membership'||err.code==='42501'?403:err.code==='P0002'?404:
 ['23505','23514'].includes(err.code)?409:err.status===413?413:500;
 const code=err instanceof Failure?err.message:({400:'INVALID_INPUT',403:'ACCESS_DENIED',404:'NOT_FOUND',409:'CONFLICT',413:'TOO_LARGE'} as Record<number,string>)[status]||'INTERNAL_ERROR';
 res.status(status).json({error:{code,requestId:res.getHeader('X-Request-Id'),message:code.replaceAll('_',' ').toLowerCase()}});
};
