import {mkdirSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {SQLiteDatabase} from '../lib/production/sqlite.mjs';
const filename=process.env.DATABASE_PATH||'./data/veio-eterno.sqlite';
if(!existsSync(filename))throw Error('Banco inexistente. Backup cancelado.');
mkdirSync('backups',{recursive:true});
const dest=resolve('backups',`veio-${new Date().toISOString().replaceAll(':','-')}.sqlite`),db=new SQLiteDatabase(filename);
try{await db.backup(dest);console.log(`Backup consistente: ${dest}`);}finally{db.close();}
