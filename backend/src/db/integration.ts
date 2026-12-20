import EmbeddedPostgres from 'embedded-postgres';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import pg from 'pg';
import {migrate} from './migrate.js';


process.env.LOG_LEVEL='silent';
const [a,b,staff,c,d]=Array.from({length:5},()=>randomUUID());
async function run(upgrade:boolean){
 const port=49000+Math.floor(Math.random()*10000);
 const password=randomUUID();
 const cluster=new EmbeddedPostgres({databaseDir:mkdtempSync(join(tmpdir(),'khata-')),port,password,
 user:'postgres',persistent:false,authMethod:'scram-sha-256',postgresFlags:['-h','127.0.0.1'],onLog:()=>{}});
 await cluster.initialise();
 await cluster.start();
 const config={host:'127.0.0.1',port,password,database:'postgres',user:'postgres'};
 const admin=new pg.Client(config);
 const runtimePassword=randomUUID();
 const db=new pg.Pool({...config,user:'udhaar_app',password:runtimePassword,max:2});
 try{
 await admin.connect();
 const q=admin.query.bind(admin);
 await q('create schema auth; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb); create function auth.uid() returns uuid language sql as $$select null::uuid$$');
 if(upgrade)await q(readFileSync(new URL('../../../supabase/schema.sql',import.meta.url),'utf8'));
 await q('insert into auth.users(id) values($1),($2),($3)',[a,b,staff]);
 if(upgrade){
 await q("insert into public.customers(id,shop_id,name) values($1,$2,'legacy')",[c,a]);
 await q("insert into public.transactions(shop_id,customer_id,type,amount_paise) values($1,$2,'payment',200)",[a,c]);
 await assert.rejects(migrate(admin,'upgrade'),/advance/);
 assert.equal((await q('select amount_paise::text from public.transactions where customer_id=$1',[c])).rows[0].amount_paise,'200');
 await q("insert into public.transactions(shop_id,customer_id,type,amount_paise,created_at) values($1,$2,'credit',500,now()-interval '1 day')",[a,c]);
 await migrate(admin,'upgrade');
 assert.equal((await q('select balance_paise from khata.customer_balances')).rows[0].balance_paise,'300');
 console.log('Upgrade reconciled, advance blocked');return;
 }
 await migrate(admin,'fresh');
 await migrate(admin,'fresh');
 // Random, test-only login in this disposable cluster.
 await q("alter role udhaar_app password '"+runtimePassword+"'");
 const original=(await q("select checksum from khata.schema_migrations where version like '001%'")).rows[0].checksum;
 await q("update khata.schema_migrations set checksum='invalid' where version like '001%'");
 await assert.rejects(migrate(admin,'fresh'),/checksum mismatch/);
 await q("update khata.schema_migrations set checksum=$1 where version like '001%'",[original]);
 await migrate(admin,'status');
 process.env.DATABASE_URL='postgresql://udhaar_app:'+runtimePassword+'@127.0.0.1:'+port+'/postgres';
 await (await import('./access.test.js')).accessTests(admin);
 const {app,pool}=await import('../app.js');
 const server=app.listen(0,'127.0.0.1');
 await new Promise<void>(resolve=>server.once('listening',resolve));
 try{
 const address=server.address();
 assert.ok(address && typeof address!=='string');
 const response=await fetch('http://127.0.0.1:'+address.port+'/api/v1/health/ready');
 assert.equal(response.status,200);
 console.log('Restricted role readiness 200');
 }finally{server.close();await pool?.end()}
 console.log((await q(`select
 (select count(*) from pg_tables where schemaname='khata') tables,
 (select count(*) from pg_indexes where schemaname='khata') indexes,
 (select count(*) from pg_constraint where connamespace='khata'::regnamespace and contype='f') fks,
 (select count(*) from pg_policies where schemaname='khata') policies,
 (select count(*) from pg_views where schemaname='khata') views,
 (select count(*) from khata.schema_migrations) migrations`)).rows);
 await q("insert into khata.shops(id,name) values($1,'A'),($2,'B')",[a,b]);
 await q("insert into khata.shop_members(shop_id,user_id,role) values($1,$1,'OWNER'),($2,$2,'OWNER'),($1,$3,'STAFF')",[a,b,staff]);
 await q("insert into khata.customers(id,shop_id,name) values($1,$2,'A'),($3,$4,'B')",[c,a,d,b]);
 const {transaction}=await import('./pool.js');
 const exec=(sql:string,args:unknown[]=[],user=a,shop=a)=>transaction(db,user,shop,x=>x.query(sql,args));
 const post=(type:string,amt:number,key=randomUUID(),target:string|null=null,customer=c,user=a)=>
 exec(`insert into khata.ledger_entries(shop_id,customer_id,type,amount_paise,idempotency_key,created_by,reverses_entry_id,note,due_date)
 values($1,$2,$3,$4,$5,$6,$7,case when $3='REVERSAL' then 'Correction' end,case when $3='CREDIT' then current_date-2 end) returning id`,[a,customer,type,amt,key,user,target],user);
 assert.equal((await exec('select * from khata.customers')).rowCount,1);
 await q("update khata.shop_members set active=false where user_id=$1",[staff]);
 await assert.rejects(exec('select 1',[],staff),/membership/);
 await q("update khata.shop_members set active=true where user_id=$1",[staff]);
 await assert.rejects(exec('select 1',[],a,b),/membership/);
 await assert.rejects(exec("insert into khata.reminder_preferences(shop_id,customer_id) values($1,$2)",[a,d]),{code:'42501'});
 await assert.rejects(q("insert into khata.reminder_preferences(shop_id,customer_id) values($1,$2)",[a,d]),{code:'23503'});
 await assert.rejects(post('CREDIT',100,undefined,null,d),/unavailable/);
 await assert.rejects(post('CREDIT',1,undefined,null,randomUUID()),/unavailable/);
 await assert.rejects(post('CREDIT',-1),{code:'23514'});
 const key=randomUUID();
 await post('CREDIT',1000000,key);
 await assert.rejects(post('CREDIT',1000000,key),{code:'23505'});
 await post('PAYMENT',300000);
 const id=(await post('PAYMENT',200000)).rows[0].id;
 async function check(expected:string){
 const row=(await exec('select * from khata.shop_financial_summary')).rows[0];
 assert.equal(row.outstanding_paise,expected);assert.equal(row.overdue_paise,expected);
 console.log('Outstanding and overdue paise',expected);
 }
 await check('500000');
 await assert.rejects(exec("update khata.customers set archived_at=now()"),/zero balance/);
 await assert.rejects(post('REVERSAL',200000,undefined,id,c,staff),{code:'42501'});
 await post('REVERSAL',200000,undefined,id);
 await check('700000');
 await assert.rejects(post('REVERSAL',200000,undefined,id),{code:'23505'});
 assert.equal((await exec('select payment_paise from khata.monthly_financial_summary')).rows[0].payment_paise,'300000');
 await assert.rejects(exec('delete from khata.ledger_entries'),{code:'42501'});
 await assert.rejects(transaction(db,a,a,async x=>{
 await x.query("update khata.customers set name='rollback'");
 throw Error('abort')}),/abort/);
 assert.equal((await exec('select name from khata.customers')).rows[0].name,'A');
 const race=await Promise.allSettled([post('PAYMENT',700000),post('PAYMENT',700000)]);
 assert.equal(race.filter(r=>r.status==='fulfilled').length,1);
 await check('0');
 assert.equal((await exec("select * from khata.audit_logs")).rowCount,5);
 await exec('update khata.customers set archived_at=now()');
 await assert.rejects(post('CREDIT',10),/unavailable/);
 assert.equal((await exec('select id from khata.customers',[],b,b)).rows[0].id,d);
 await Promise.all([1,2].map(async()=>assert.equal((await db.query("select nullif(current_setting('khata.actor',true),'') actor")).rows[0].actor,null)));
 console.log('Tenant, role, rollback, pooled context, archive and ledger checks passed');
 }finally{await db.end();await admin.end();await cluster.stop()}
}
try{
 await run(false);
 await run(true);
}catch(error){
 console.error(error);
 process.exitCode=1;
}
