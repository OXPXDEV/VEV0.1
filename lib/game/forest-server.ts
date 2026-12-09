import {database} from './server';
import {ensureShop} from './shop-server';
import {isAdminUser} from './admin-access';
import {DEFAULT_FOREST_SETTINGS,validateForestSettings} from './forest-catalog.mjs';

export async function forestSettings(){await ensureShop();const row=await database().prepare("SELECT config,version FROM shop_settings WHERE id='forest'").first<any>();return row?{...JSON.parse(row.config),version:row.version}:structuredClone(DEFAULT_FOREST_SETTINGS);}
export async function forestAdminData(){const db=database();return {settings:await forestSettings(),audit:(await db.prepare("SELECT actor,reason,created FROM shop_audit WHERE subject='forest' ORDER BY created DESC LIMIT 30").all()).results};}
export async function saveForestSettings(actor:string,a:any){
 if(!isAdminUser(actor))throw Error('Acesso exclusivo do administrador.');const db=database(),before=await forestSettings(),op=`forest-admin:${actor}:${a.key}`;
 if(await db.prepare('SELECT id FROM shop_audit WHERE id=?').bind(op).first())return {forest:await forestAdminData(),replayed:true};
 if(before.version!==a.expectedVersion)throw Error('A floresta mudou. Atualize antes de salvar.');
 const config=validateForestSettings(a.config),now=Date.now();await db.prepare("INSERT OR IGNORE INTO shop_settings(id,config,version,updated) VALUES('forest',?,0,?)").bind(JSON.stringify(DEFAULT_FOREST_SETTINGS),now).run();
 await db.batch([
  db.prepare("INSERT INTO transaction_guards(id,ok) VALUES(?,(SELECT version=? FROM shop_settings WHERE id='forest'))").bind(op,before.version),
  db.prepare("UPDATE shop_settings SET config=?,version=version+1,updated=? WHERE id='forest' AND version=?").bind(JSON.stringify(config),now,before.version),
  db.prepare('INSERT INTO shop_audit(id,actor,subject,action,reason,before_json,after_json,created) VALUES(?,?,?,?,?,?,?,?)').bind(op,actor,'forest','forestConfig',a.reason.trim(),JSON.stringify(before),JSON.stringify(config),now)
 ]);return {forest:await forestAdminData()};
}
