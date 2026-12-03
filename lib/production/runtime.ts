import 'server-only';
import {SQLiteDatabase} from './sqlite.mjs';
import {storage} from './storage';
const globalDb=globalThis as typeof globalThis & {veioDb?:SQLiteDatabase};
export const env={
 get DB(){
  if(process.env.BACKEND_URL||process.env.VERCEL)throw Error('Banco local desativado no frontend. Configure BACKEND_URL para o backend persistente.');
  return globalDb.veioDb??=new SQLiteDatabase(process.env.DATABASE_PATH||'./data/veio-eterno.sqlite');
 },
 get ADMIN_USER_IDS(){return process.env.ADMIN_USER_IDS||'';},
 get BUCKET(){return storage;},
};
