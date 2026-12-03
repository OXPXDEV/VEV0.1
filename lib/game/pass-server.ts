import {expandPassMissions,MISSION_PACK_VERSION} from './pass-missions.mjs';
import {settlePlayer} from './boost-server';
import {database,loadPlayer,synchronize} from './server';
import {isAdminUser} from './admin-access';
import {defaultBattlePass,validatePassConfig,newPassProgress,passView,applyPassOperation} from './battle-pass.mjs';
import {setPassSeason} from './pass-activity.mjs';
import {migrateState,candidates,ONLINE_LEASE,GAME_VERSION} from './engine.mjs';
export class PassError extends Error {constructor(message:string,public status=400){super(message);}}
const reject=(message:string,status=400):never=>{throw new PassError(message,status);};
let ready:Promise<unknown>|undefined;
export async function ensureBattlePass(){
 if(!ready){const db=database();ready=db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS battle_pass_seasons(id TEXT PRIMARY KEY,config TEXT NOT NULL,version INTEGER NOT NULL,active INTEGER NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL)'),
  db.prepare('CREATE UNIQUE INDEX IF NOT EXISTS battle_pass_one_active ON battle_pass_seasons(active) WHERE active=1'),
  db.prepare('CREATE TABLE IF NOT EXISTS battle_pass_players(player TEXT NOT NULL,season TEXT NOT NULL,progress TEXT NOT NULL,version INTEGER NOT NULL,updated INTEGER NOT NULL,PRIMARY KEY(player,season))'),
  db.prepare('CREATE TABLE IF NOT EXISTS battle_pass_audit(id TEXT PRIMARY KEY,actor TEXT NOT NULL,season TEXT NOT NULL,reason TEXT NOT NULL,before_json TEXT NOT NULL,after_json TEXT NOT NULL,created INTEGER NOT NULL)'),
  db.prepare('INSERT OR IGNORE INTO battle_pass_seasons(id,config,version,active,created,updated) SELECT ?,?,1,1,?,? WHERE NOT EXISTS(SELECT 1 FROM battle_pass_seasons)').bind('first-expedition',JSON.stringify(defaultBattlePass()),Date.now(),Date.now())
 ]).catch(e=>{ready=undefined;throw e;});}await ready;
}
export async function getPassConfig(){
 await ensureBattlePass();const db=database();for(let attempt=0;attempt<5;attempt++){
  const row=await db.prepare('SELECT * FROM battle_pass_seasons WHERE active=1').first<any>();if(!row)reject('Temporada indisponível.',503);const before=JSON.parse(row.config);
  if(before.missionPackVersion>=MISSION_PACK_VERSION)return {...before,version:row.version};
  const now=Date.now(),config=validatePassConfig(expandPassMissions(before,now)),op=`mission-pack-40:${row.id}:${row.version}`;
  try{await db.batch([
   db.prepare('INSERT INTO transaction_guards(id,ok) VALUES(?,(SELECT active=1 AND version=? FROM battle_pass_seasons WHERE id=?))').bind(op,row.version,row.id),
   db.prepare('UPDATE battle_pass_seasons SET config=?,version=version+1,updated=? WHERE id=?').bind(JSON.stringify(config),now,row.id),
   db.prepare('INSERT INTO battle_pass_audit(id,actor,season,reason,before_json,after_json,created) VALUES(?,?,?,?,?,?,?)').bind(op,'system',row.id,'Ampliação para 10 missões diárias, 10 semanais e 20 mensais',JSON.stringify(before),JSON.stringify(config),now)
  ]);return {...config,version:row.version+1};}catch{if(attempt===4)reject('O passe está sendo atualizado. Tente novamente.',409);}
 }
}
async function playerProgress(player:string,season:string){const db=database();await db.prepare('INSERT OR IGNORE INTO battle_pass_players(player,season,progress,version,updated) VALUES(?,?,?,0,?)').bind(player,season,JSON.stringify(newPassProgress()),Date.now()).run();return (await db.prepare('SELECT * FROM battle_pass_players WHERE player=? AND season=?').bind(player,season).first<any>())!;}
export async function publicPass(player:string,name:string){const game=await synchronize(player,name),config=await getPassConfig(),row=await playerProgress(player,config.id);return {...game,battlePass:passView(game.state,config,JSON.parse(row.progress),Date.now())};}
export async function passAction(player:string,name:string,a:any){
 if(typeof a.key!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(a.key))reject('Operação inválida.');const db=database(),op=`${player}:${a.key}`,seed=crypto.randomUUID(),now=Date.now();
 for(let attempt=0;attempt<5;attempt++){
  if(await db.prepare('SELECT id FROM ledger WHERE id=?').bind(op).first())return publicPass(player,name);
  const config=await getPassConfig();if(a.season!==config.id||a.configVersion!==config.version)reject('O passe foi atualizado. Confira a temporada antes de continuar.',409);
  if(a.type==='passVip'&&(a.price!==config.vipPrice||a.currency!==config.currency))reject('O preço mudou. Confira o valor antes de ativar.',409);
  const row=await loadPlayer(player,name),state=JSON.parse(row.state);setPassSeason(state,config);const summary=await settlePlayer(state,now);migrateState(state);state.onlineUntil=now+ONLINE_LEASE;
  const current=await playerProgress(player,config.id),progress=JSON.parse(current.progress),grant=applyPassOperation(state,config,progress,a,seed,now),currency=a.type==='passVip'?config.currency:'gold',amount=grant.state[currency]-state[currency];
  try{await db.batch([
   db.prepare('INSERT INTO transaction_guards(id,ok) VALUES(?,((SELECT version FROM players WHERE id=?)=? AND (SELECT version FROM battle_pass_players WHERE player=? AND season=?)=? AND (SELECT active=1 AND version=? FROM battle_pass_seasons WHERE id=?)))').bind(op,player,row.version,player,config.id,current.version,config.version,config.id),
   db.prepare('UPDATE players SET state=?,version=version+1 WHERE id=?').bind(JSON.stringify(grant.state),player),
   db.prepare('UPDATE battle_pass_players SET progress=?,version=version+1,updated=? WHERE player=? AND season=?').bind(JSON.stringify(grant.progress),now,player,config.id),
   db.prepare('INSERT INTO ledger(id,player,realm,kind,currency,amount,note,created) VALUES(?,?,?,?,?,?,?,?)').bind(op,player,'test',a.type,currency,amount,a.type==='passVip'?`VIP ativado · ${config.name}`:a.type==='passMission'?'Pontos de missão recebidos':`Recompensa do passe · ${grant.delivered.map(x=>x.name).join(', ')}`,now)
  ]);return {state:grant.state,summary,candidates:candidates(grant.state,now),now,gameVersion:GAME_VERSION,battlePass:passView(grant.state,config,grant.progress,now),delivered:grant.delivered};}catch{if(attempt===4)reject('O passe recebeu outra alteração. Atualize e tente novamente.',409);}
 }
}
export async function adminPassData(actor:string){
 if(!isAdminUser(actor))reject('Acesso exclusivo do administrador principal.',403);const config=await getPassConfig(),db=database();const [seasons,audit,stats]=await Promise.all([
  db.prepare("SELECT id,version,active,config ->> '$.name' name,created FROM battle_pass_seasons ORDER BY created DESC LIMIT 50").all(),
  db.prepare('SELECT id,actor,season,reason,created FROM battle_pass_audit ORDER BY created DESC LIMIT 30').all(),
  db.prepare("SELECT count(*) players,coalesce(sum(CASE WHEN progress ->> '$.vip' THEN 1 ELSE 0 END),0) vip,coalesce(sum(progress ->> '$.xp'),0) xp FROM battle_pass_players WHERE season=?").bind(config.id).first()
 ]);return {config,seasons:seasons.results,audit:audit.results,stats};
}
export async function adminPassWrite(actor:string,a:any){
 if(!isAdminUser(actor))reject('Acesso exclusivo do administrador principal.',403);await ensureBattlePass();if(typeof a.key!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(a.key))reject('Operação inválida.');if(typeof a.reason!=='string'||a.reason.trim().length<3||a.reason.length>300)reject('Informe um motivo de 3 a 300 caracteres.');
 const db=database(),op=`pass-admin:${actor}:${a.key}`;if(await db.prepare('SELECT id FROM battle_pass_audit WHERE id=?').bind(op).first())return {pass:await adminPassData(actor),replayed:true};
 const before=await getPassConfig();if(a.expectedVersion!==before.version||a.expectedSeason!==before.id)reject('A temporada mudou. Atualize o painel.',409);const config=validatePassConfig(a.config),now=Date.now(),fresh=a.type==='passNewSeason';
 if(!fresh&&config.id!==before.id)reject('Use Nova temporada para criar outro passe.');if(fresh&&await db.prepare('SELECT id FROM battle_pass_seasons WHERE id=?').bind(config.id).first())reject('Identificador da temporada já usado.');
 const statements=[db.prepare('INSERT INTO transaction_guards(id,ok) VALUES(?,(SELECT active=1 AND version=? FROM battle_pass_seasons WHERE id=?))').bind(op,before.version,before.id)];
 if(fresh){statements.push(db.prepare('UPDATE battle_pass_seasons SET active=0 WHERE id=?').bind(before.id),db.prepare('INSERT INTO battle_pass_seasons(id,config,version,active,created,updated) VALUES(?,?,1,1,?,?)').bind(config.id,JSON.stringify(config),now,now));}
 else statements.push(db.prepare('UPDATE battle_pass_seasons SET config=?,version=version+1,updated=? WHERE id=?').bind(JSON.stringify(config),now,config.id));
 statements.push(db.prepare('INSERT INTO battle_pass_audit(id,actor,season,reason,before_json,after_json,created) VALUES(?,?,?,?,?,?,?)').bind(op,actor,config.id,a.reason.trim(),JSON.stringify(before),JSON.stringify(config),now));
 try{await db.batch(statements);}catch{if(await db.prepare('SELECT id FROM battle_pass_audit WHERE id=?').bind(op).first())return {pass:await adminPassData(actor),replayed:true};reject('Uma alteração simultânea impediu a gravação. Atualize o painel.',409);}
 return {pass:await adminPassData(actor)};
}
