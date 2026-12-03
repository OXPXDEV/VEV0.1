import {database,loadPlayer,synchronize} from './server';
import {ensureShop,adminShopData,ShopError} from './shop-server';
import {isAdminUser} from './admin-access';
import {settlePlayer} from './boost-server';
import {migrateState,candidates,ONLINE_LEASE,GAME_VERSION} from './engine.mjs';
import {DEFAULT_MINE_EXPANSION,validateExpansionSettings,purchaseExpansion} from './mine-expansion.mjs';
export async function getExpansionSettings(){
 await ensureShop();const row=await database().prepare("SELECT config,version FROM shop_settings WHERE id='mine-expansion'").first<any>();return row?{...JSON.parse(row.config),version:row.version}:DEFAULT_MINE_EXPANSION;
}
export async function saveExpansionSettings(actor:string,a:any){
 if(!isAdminUser(actor))throw new ShopError('Acesso exclusivo do administrador.',403);
 await ensureShop();
 const db=database(),op=`expansion-admin:${actor}:${a.key}`,now=Date.now();
 if(await db.prepare('SELECT id FROM shop_audit WHERE id=?').bind(op).first())return {shop:await adminShopData(actor),replayed:true};
 const before=await getExpansionSettings();if(a.expectedVersion!==before.version)throw new ShopError('A configuração mudou. Atualize antes de salvar.',409);
 const config=validateExpansionSettings(a.config),check=before.version===0?"SELECT count(*)=0 FROM shop_settings WHERE id='mine-expansion'":"SELECT version=? FROM shop_settings WHERE id='mine-expansion'";
 const guard=db.prepare(`INSERT INTO transaction_guards(id,ok) VALUES(?,(${check}))`),write=before.version===0?db.prepare('INSERT INTO shop_settings(id,config,version,updated) VALUES(?,?,1,?)').bind('mine-expansion',JSON.stringify(config),now):db.prepare("UPDATE shop_settings SET config=?,version=version+1,updated=? WHERE id='mine-expansion'").bind(JSON.stringify(config),now);
 try{await db.batch([before.version===0?guard.bind(op):guard.bind(op,before.version),write,db.prepare('INSERT INTO shop_audit(id,actor,subject,action,reason,before_json,after_json,created) VALUES(?,?,?,?,?,?,?,?)').bind(op,actor,'mine-expansion',a.type,a.reason,JSON.stringify(before),JSON.stringify(config),now)]);}catch{if(!await db.prepare('SELECT id FROM shop_audit WHERE id=?').bind(op).first())throw new ShopError('Configuração alterada em outra sessão. Atualize a loja.',409);}
 return {shop:await adminShopData(actor)};
}
export async function buyExpansion(player:string,name:string,a:any){
 if(typeof a.key!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(a.key))throw new ShopError('Operação inválida.',400);
 const db=database(),op=`${player}:${a.key}`,now=Date.now();
 for(let attempt=0;attempt<5;attempt++){
  if(await db.prepare('SELECT id FROM ledger WHERE id=?').bind(op).first())return synchronize(player,name);
  const settings=await getExpansionSettings(),row=await loadPlayer(player,name),state=JSON.parse(row.state),summary=await settlePlayer(state,now);migrateState(state);state.onlineUntil=now+ONLINE_LEASE;
  const quote=purchaseExpansion(state,settings,a,now),check=settings.version===0?"(SELECT count(*)=0 FROM shop_settings WHERE id='mine-expansion')":"(SELECT version FROM shop_settings WHERE id='mine-expansion')=?",params=settings.version===0?[op,player,row.version]:[op,player,row.version,settings.version];
  try{await db.batch([
   db.prepare(`INSERT INTO transaction_guards(id,ok) VALUES(?,((SELECT version FROM players WHERE id=?)=? AND ${check}))`).bind(...params),
   db.prepare('UPDATE players SET state=?,version=version+1 WHERE id=?').bind(JSON.stringify(state),player),
   db.prepare('INSERT INTO shop_orders(id,player,player_name,offer_id,title,kind,delivered,packs,quantity,currency,total,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(op,player,state.name,'mine-expansion',`Expansão permanente ${quote.next.level}/4`,'expansion',JSON.stringify(quote),1,1,'lumita',quote.price,now),
   db.prepare('INSERT INTO ledger(id,player,realm,kind,currency,amount,note,created) VALUES(?,?,?,?,?,?,?,?)').bind(op,player,'test','mineExpand','lumita',-quote.price,`Todas as minas: ${quote.next.width} × ${quote.next.height} blocos`,now)
  ]);return {state,summary,candidates:candidates(state,now),now,gameVersion:GAME_VERSION};}catch{if(attempt===4)throw new ShopError('Uma alteração simultânea impediu a compra. Atualize a loja.',409);}
 }
}
