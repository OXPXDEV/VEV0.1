import {database} from './server';
import {ensureShop} from './shop-server';
import {isAdminUser} from './admin-access';
import {DEFAULT_FISHING_SETTINGS,validateFishingSettings} from './fishing-catalog.mjs';

export async function fishingSettings(){await ensureShop();const row=await database().prepare("SELECT config,version FROM shop_settings WHERE id='fishing'").first<any>();return row?{...JSON.parse(row.config),version:row.version}:structuredClone(DEFAULT_FISHING_SETTINGS);}
export async function fishingAdminData(){const db=database();return {settings:await fishingSettings(),audit:(await db.prepare("SELECT actor,reason,created FROM shop_audit WHERE subject='fishing' ORDER BY created DESC LIMIT 30").all()).results};}
export async function saveFishingSettings(actor:string,a:any){
 if(!isAdminUser(actor))throw Error('Acesso exclusivo do administrador.');const db=database(),before=await fishingSettings(),op=`fishing-admin:${actor}:${a.key}`;
 if(await db.prepare('SELECT id FROM shop_audit WHERE id=?').bind(op).first())return {fishing:await fishingAdminData(),replayed:true};
 if(before.version!==a.expectedVersion)throw Error('A pesca mudou. Atualize antes de salvar.');
 const config=validateFishingSettings(a.config),now=Date.now();await db.prepare("INSERT OR IGNORE INTO shop_settings(id,config,version,updated) VALUES('fishing',?,0,?)").bind(JSON.stringify(DEFAULT_FISHING_SETTINGS),now).run();
 await db.batch([
  db.prepare("INSERT INTO transaction_guards(id,ok) VALUES(?,(SELECT version=? FROM shop_settings WHERE id='fishing'))").bind(op,before.version),
  db.prepare("UPDATE shop_settings SET config=?,version=version+1,updated=? WHERE id='fishing' AND version=?").bind(JSON.stringify(config),now,before.version),
  db.prepare('INSERT INTO shop_audit(id,actor,subject,action,reason,before_json,after_json,created) VALUES(?,?,?,?,?,?,?,?)').bind(op,actor,'fishing','fishingConfig',a.reason.trim(),JSON.stringify(before),JSON.stringify(config),now)
 ]);return {fishing:await fishingAdminData()};
}
