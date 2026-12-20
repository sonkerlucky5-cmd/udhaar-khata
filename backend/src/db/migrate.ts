import 'dotenv/config';
import pg from 'pg';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export async function migrate(client:pg.Client, mode:string) {
 const q=client.query.bind(client);
 const dir=new URL('../../migrations/',import.meta.url);
 const files=readdirSync(dir).filter(f=>f.endsWith('.sql')).sort();
 await q('begin');
 try {
 await q("select pg_advisory_xact_lock(7412801)");
 await q("set local search_path=khata,pg_catalog,pg_temp");
 if(!['fresh','upgrade','status'].includes(mode))throw Error('Unknown migration mode');
 const exists=(await q("select to_regclass('khata.schema_migrations') as id")).rows[0].id;
 const old=exists?(await q('select * from schema_migrations order by version')).rows:[];
 if(old.length>files.length) throw Error('missing files');
 const legacy=(await q("select to_regclass('public.shops') as id")).rows[0].id;
 if(!exists && mode!=='status'){
 if(Boolean(legacy)!==(mode==='upgrade')) throw Error('wrong migration mode');
 await q(`create schema khata;
 create table schema_migrations(id uuid primary key default gen_random_uuid(),version text unique not null,
 checksum text not null,created_at timestamptz not null default now(), updated_at timestamptz not null default now())`);
 }
 for(const [i,file] of files.entries()){
 const sql=readFileSync(new URL(file,dir),'utf8').replaceAll('\r\n','\n');
 const backfill=i===7?readFileSync(new URL('../../legacy.sql',import.meta.url),'utf8').replaceAll('\r\n','\n'):'';
 const checksum=createHash('sha256').update(sql+backfill).digest('hex');
 if(old[i] && (old[i].version!==file||old[i].checksum!==checksum)) throw Error('checksum mismatch');
 if(mode==='status'){console.log(file,old[i]?'applied':'pending');continue}
 if(old[i])continue;
 await q(sql);
 if(i===7 && !exists && legacy) await q(backfill);
 await q('insert into schema_migrations(version,checksum) values($1,$2)',[file,checksum]);
 }
 if(!exists && legacy && mode==='upgrade'){
 const diff=await q(`select 1 from public.customer_balances a full join khata.customer_balances b
 on a.shop_id=b.shop_id and a.id=b.customer_id where a.balance_paise is distinct from b.balance_paise`);
 if(diff.rowCount)throw Error('balance mismatch');
 }
 await q('commit');
 }catch(error){await q('rollback');throw error}
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const url=process.env.MIGRATION_DATABASE_URL;
 if(!url || !/^postgres(?:ql)?:\/\/(?:[^@/?#]+@)?(?:localhost|127\.0\.0\.1)(?::\d+)?\/udhaar_(dev|test)$/.test(url)||process.env.NODE_ENV==='production')
 throw Error('Use a local MIGRATION_DATABASE_URL for udhaar_dev or udhaar_test');
 const client=new pg.Client({connectionString:url,connectionTimeoutMillis:5000});
 try{await client.connect();await migrate(client,process.argv[2]||'fresh')}
 catch(error){
   console.error(error instanceof Error && error.message==='legacy advance requires review'
    ? 'Legacy advance detected. Reconcile the source before retrying. Upgrade rolled back.'
    : 'Migration failed. Review mode, source data, permissions and checksums.');
   process.exitCode=1
 }
 finally{await client.end()}
}
