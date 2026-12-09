import {database} from './server';
import {settle,migrateState} from './engine.mjs';
import {validateBoost,grantBoost,ensureBoosts} from './boosts.mjs';
import {isAdminUser} from './admin-access';
import {settleFishing} from './fishing.mjs';
import {fishingSettings} from './fishing-server';
import {settleForest} from './forest.mjs';
import {forestSettings} from './forest-server';

export async function settlePlayer(state:any,now=Date.now()){
 ensureBoosts(state);
 const rows=await database().prepare('SELECT data FROM server_boosts WHERE ends>? AND starts<=? ORDER BY starts').bind(state.lastAt,now).all<any>();
 state.serverBoosts=rows.results.map(r=>JSON.parse(r.data));
 const summary:any=settle(state,now);
 summary.fishing=settleFishing(state,now,await fishingSettings());
 summary.forest=settleForest(state,now,await forestSettings());
 // Keep active events for display; future settlements reload the authoritative history.
 state.serverBoosts=state.serverBoosts.filter((b:any)=>b.end>now);
 state.activeBoosts=state.activeBoosts.filter((b:any)=>b.end>now);
 return summary;
}
export async function adminBoostData(actor:string){
 if(!isAdminUser(actor))throw Error('Acesso exclusivo do administrador.');
 const db=database(),[defs,events,audit,players]=await Promise.all([
  db.prepare('SELECT data FROM boost_definitions ORDER BY created DESC LIMIT 500').all<any>(),
  db.prepare('SELECT data FROM server_boosts ORDER BY starts DESC LIMIT 40').all<any>(),
  db.prepare('SELECT actor,target,action,reason,created FROM boost_audit ORDER BY created DESC LIMIT 40').all<any>(),
  db.prepare("SELECT id,name FROM players WHERE realm='test' AND id<>'test:merchant' ORDER BY name LIMIT 500").all<any>()
 ]);
 return {definitions:defs.results.map(r=>JSON.parse(r.data)),events:events.results.map(r=>JSON.parse(r.data)),audit:audit.results,players:players.results};
}
export async function adminBoostWrite(actor:string,a:any){
 if(!isAdminUser(actor))throw Error('Acesso exclusivo do administrador.');
 const db=database(),op=`boost:${actor}:${a.key}`,now=Date.now();
 if(await db.prepare('SELECT id FROM boost_audit WHERE id=?').bind(op).first())return {boosts:await adminBoostData(actor),replayed:true};
 const statements:D1PreparedStatement[]=[],target=String(a.target||'server');let payload:any;
 if(a.type==='boostCreate'){
  const n=await db.prepare('SELECT count(*) n FROM boost_definitions').first<any>();if(n.n>=500)throw Error('Limite de 500 modelos de bônus atingido.');
  payload={...validateBoost(a.definition),id:crypto.randomUUID(),created:now};
  statements.push(db.prepare('INSERT INTO boost_definitions(id,data,created) VALUES(?,?,?)').bind(payload.id,JSON.stringify(payload),now));
 }else{
  const row=await db.prepare('SELECT data FROM boost_definitions WHERE id=?').bind(a.boostId).first<any>();if(!row)throw Error('Carta de bônus não encontrada.');
  const definition=JSON.parse(row.data);
  if(a.type==='boostServer'){
   payload={...definition,id:crypto.randomUUID(),start:now,end:now+definition.minutes*60000,minerId:null};
   statements.push(db.prepare('INSERT INTO transaction_guards(id,ok) VALUES(?,(SELECT count(*)=0 FROM server_boosts WHERE type=? AND ends>?))').bind(op,definition.type,now));
   statements.push(db.prepare('INSERT INTO server_boosts(id,type,starts,ends,data) VALUES(?,?,?,?,?)').bind(payload.id,definition.type,now,payload.end,JSON.stringify(payload)));
  }else if(a.type==='boostGrant'){
   if(target==='test:merchant')throw Error('O balcão do sistema é somente leitura.');
   if(target==='server'||!a.target)throw Error('Escolha um jogador.');
   const row=await db.prepare("SELECT * FROM players WHERE id=? AND realm='test'").bind(target).first<any>();if(!row)throw Error('Jogador não encontrado.');
   if(row.version!==a.expectedVersion)throw Error('O jogador mudou. Atualize o destinatário antes de entregar as cartas.');
   const state=JSON.parse(row.state);await settlePlayer(state,now);migrateState(state);grantBoost(state,definition,a.quantity);payload={definition,quantity:a.quantity};
   statements.push(db.prepare('INSERT INTO transaction_guards(id,ok) VALUES(?,(SELECT version=? FROM players WHERE id=?))').bind(op,row.version,target));
   statements.push(db.prepare('UPDATE players SET state=?,version=version+1 WHERE id=? AND version=?').bind(JSON.stringify(state),target,row.version));
  }else throw Error('Operação de bônus inválida.');
 }
 statements.push(db.prepare('INSERT INTO boost_audit(id,actor,target,action,reason,data,created) VALUES(?,?,?,?,?,?,?)').bind(op,actor,a.type==='boostGrant'?target:'server',a.type,a.reason.trim(),JSON.stringify(payload),now));
 try{await db.batch(statements);}catch{if(await db.prepare('SELECT id FROM boost_audit WHERE id=?').bind(op).first())return {boosts:await adminBoostData(actor),replayed:true};throw Error('Houve uma alteração simultânea ou já existe um bônus deste tipo no servidor. Atualize e tente novamente.');}
 return {boosts:await adminBoostData(actor)};
}
