import pg from 'pg';
import {env} from '../config/env.js';
import {z} from 'zod';

export const pool=env.DATABASE_URL ? new pg.Pool({connectionString:env.DATABASE_URL,
 max:env.DB_POOL_SIZE,connectionTimeoutMillis:5000,idleTimeoutMillis:30000,statement_timeout:10000}) : undefined;
pool?.on('error',()=>console.error('Database connection lost'));

export async function transaction<T>(db:pg.Pool,user:string,shop:string|null,fn:(c:pg.PoolClient,role:string|null)=>Promise<T>,snapshot=false){
 const client=await db.connect();
 let released=false;
 try{
 await client.query(snapshot?'begin isolation level repeatable read read only':'begin');
 await client.query('set local role udhaar_app');
 await client.query("select set_config('khata.actor',$1,true),set_config('khata.shop',$2,true)",[z.string().uuid().parse(user),shop===null?"":z.string().uuid().parse(shop)]);
 const result=await client.query('select khata.member_role($1) as role',[shop]);
 if(shop!==null&&!result.rows[0].role)throw Error('Inactive membership');
 const value=await fn(client,result.rows[0].role);
 await client.query('commit');
 return value;
 }catch(error){await client.query('rollback').catch(()=>{client.release(true);released=true});throw error}
 finally{if(!released)client.release()}
}

export async function readiness(){
 if(!pool)return 'not-configured';
 try{
 const check=await pool.query("select current_user='udhaar_app' and to_regclass('khata.customer_balances') is not null and exists(select from information_schema.columns where table_schema='khata' and table_name='ledger_entries' and column_name='request_hash') as ok");
 return check.rows[0].ok?'ok':'unavailable';
 }catch{return 'unavailable'}
}
