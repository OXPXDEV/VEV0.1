import {saveExpansionSettings} from './expansion-server';
import {adminAnnouncementData,saveAnnouncement} from './announcements.mjs';
import {adminReason} from './admin-reason.mjs';
import {settlePlayer} from './boost-server';
import {adminBoostData,adminBoostWrite} from './boost-server';
import {adminPassData,adminPassWrite} from './pass-server';
import {adminShopData,adminShopWrite} from './shop-server';
import {database} from './server';
import {isAdminUser} from './admin-access';
import {applyAdminChange} from './admin-actions.mjs';
import {migrateState,GAME_VERSION} from './engine.mjs';
import {receiveMarketTools} from './market.mjs';
import {receiveMarketChest} from './chests.mjs';
import {FOREST_KINDS} from './forest-catalog.mjs';
import {receiveForestItem} from './forest.mjs';
import {forestAdminData,saveForestSettings} from './forest-server';
import {FISHING_KINDS} from './fishing-catalog.mjs';
import {receiveFishingItem} from './fishing.mjs';
import {fishingAdminData,saveFishingSettings} from './fishing-server';

export class AdminError extends Error {constructor(message:string,public status=400){super(message);}}
const reject=(message:string,status=400):never=>{throw new AdminError(message,status);};
let initialized:Promise<unknown>|undefined;
async function authorize(actor:string){
 if(!isAdminUser(actor))reject('Acesso exclusivo do administrador principal.',403);
 if(!initialized){const db=database();initialized=db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS admin_audit (id TEXT PRIMARY KEY NOT NULL,actor TEXT NOT NULL,target TEXT NOT NULL,action TEXT NOT NULL,reason TEXT NOT NULL,before_state TEXT NOT NULL,after_state TEXT NOT NULL,listing_changes TEXT NOT NULL,target_version INTEGER NOT NULL,created INTEGER NOT NULL)'),
  db.prepare('CREATE INDEX IF NOT EXISTS admin_audit_created ON admin_audit(created)'),
  db.prepare('CREATE INDEX IF NOT EXISTS admin_audit_target ON admin_audit(target,created)')
 ]).catch(e=>{initialized=undefined;throw e;});}await initialized;
}
async function player(id:string){const row=await database().prepare("SELECT * FROM players WHERE id=? AND realm='test'").bind(id).first<any>();if(!row)reject('Jogador não encontrado.',404);return row;}
function stateOf(row:any){const s=JSON.parse(row.state);migrateState(s);return s;}
export async function adminDetail(actor:string,id:string){
 await authorize(actor);const row=await player(id),s=stateOf(row),db=database();
 const [listings,history]=await Promise.all([
  db.prepare("SELECT * FROM listings WHERE seller=? AND realm='test' ORDER BY created DESC LIMIT 100").bind(id).all(),
  db.prepare("SELECT id,kind,currency,amount,note,created FROM ledger WHERE player=? AND realm='test' ORDER BY created DESC LIMIT 30").bind(id).all()
 ]);return {id:row.id,version:row.version,state:s,listings:listings.results,history:history.results,system:row.id==='test:merchant'};
}
export async function adminRead(actor:string,url:URL){
 await authorize(actor);const db=database(),view=url.searchParams.get('view')||'overview',query=(url.searchParams.get('q')||'').slice(0,100),offset=Math.max(0,Math.min(100000,Math.floor(Number(url.searchParams.get('offset'))||0)));
 if(view==='forest')return {forest:await forestAdminData()};
 if(view==='fishing')return {fishing:await fishingAdminData()};
 if(view==='announcements')return {announcements:await adminAnnouncementData(db)};
 if(view==='boosts')return {boosts:await adminBoostData(actor)};
 if(view==='pass')return {pass:await adminPassData(actor)};
 if(view==='shop')return {shop:await adminShopData(actor)};
 if(view==='player')return {detail:await adminDetail(actor,url.searchParams.get('id')||'')};
 if(view==='players'){
  const rows=await db.prepare("SELECT id,version,json_extract(state,'$.name') name,json_extract(state,'$.rank') rank,json_extract(state,'$.gold') gold,json_extract(state,'$.lumita') lumita,json_array_length(state,'$.miners') miners,json_extract(state,'$.adminSuspended') suspended,json_extract(state,'$.onlineUntil') onlineUntil FROM players WHERE realm='test' AND (instr(lower(state ->> '$.name'),lower(?))>0 OR instr(lower(id),lower(?))>0) ORDER BY id LIMIT 26 OFFSET ?").bind(query,query,offset).all();
  return {players:rows.results.slice(0,25),nextOffset:rows.results.length>25?offset+25:null};
 }
 if(view==='market'){
  const status=url.searchParams.get('status')||'active';if(!['active','sold','cancelled'].includes(status))reject('Situação inválida.');
  const rows=await db.prepare("SELECT * FROM listings WHERE realm='test' AND status=? AND (instr(lower(seller_name),lower(?))>0 OR instr(lower(id),lower(?))>0 OR instr(lower(kind),lower(?))>0) ORDER BY created DESC LIMIT 26 OFFSET ?").bind(status,query,query,query,offset).all();
  return {listings:rows.results.slice(0,25),nextOffset:rows.results.length>25?offset+25:null};
 }
 if(view==='audit'){
  const rows=await db.prepare('SELECT id,actor,target,action,reason,target_version,created FROM admin_audit WHERE instr(lower(target),lower(?))>0 OR instr(lower(reason),lower(?))>0 ORDER BY created DESC LIMIT 26 OFFSET ?').bind(query,query,offset).all();
  return {audit:rows.results.slice(0,25),nextOffset:rows.results.length>25?offset+25:null};
 }
 if(view!=='overview')reject('Visão inválida.');
 const [stats,offers,recent]=await Promise.all([
  db.prepare("SELECT count(*) players,coalesce(sum(json_array_length(state,'$.miners')),0) miners,coalesce(sum(json_extract(state,'$.gold')),0) gold,coalesce(sum(json_extract(state,'$.lumita')),0) lumita,coalesce(sum(CASE WHEN json_extract(state,'$.adminSuspended')=1 THEN 1 ELSE 0 END),0) suspended,coalesce(sum(CASE WHEN json_extract(state,'$.onlineUntil')>? AND coalesce(json_extract(state,'$.adminSuspended'),0)=0 THEN 1 ELSE 0 END),0) online FROM players WHERE realm='test' AND id<>'test:merchant'").bind(Date.now()).first(),
  db.prepare("SELECT count(*) n FROM listings WHERE realm='test' AND status='active'").first<any>(),
  db.prepare('SELECT id,actor,target,action,reason,target_version,created FROM admin_audit ORDER BY created DESC LIMIT 8').all()
 ]);return {stats:{...stats,offers:offers?.n||0},audit:recent.results,gameVersion:GAME_VERSION};
}
function returnEscrow(s:any,l:any){const item=JSON.parse(l.item);
 if(FOREST_KINDS.includes(l.kind)){receiveForestItem(s,l.kind,item,l.quantity);return;}
 if(FISHING_KINDS.includes(l.kind)){receiveFishingItem(s,l.kind,item,l.quantity);return;}
 if(l.kind==='ore')s.ores[item.ore]=(s.ores[item.ore]||0)+l.quantity;
 else if(l.kind==='tool')receiveMarketTools(s,item,l.quantity);
 else if(l.kind==='chest'||l.kind==='chestKey')receiveMarketChest(s,l.kind,item,l.quantity);
 else if(l.kind==='crystal'||l.kind==='essence'){const bag=l.kind==='crystal'?s.crystals:s.essences;bag[item.id]=(bag[item.id]||0)+l.quantity;}
 else if(l.kind==='miner'){const m=s.miners.find((m:any)=>m.id===item.id&&m.listed);if(!m)reject('Minerador anunciado não encontrado.');m.listed=false;}
 else reject('Categoria de anúncio desconhecida.');
}
export async function adminWrite(actor:string,a:any){
 await authorize(actor);if(typeof a.key!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(a.key))reject('Identificador de operação inválido.');
 a={...a,reason:adminReason(a)};
 if(a.type==='announcementSave')return {announcements:await saveAnnouncement(database(),actor,a)};
 if(a.type==='forestConfig')return saveForestSettings(actor,a);
 if(a.type==='fishingConfig')return saveFishingSettings(actor,a);
 if(a.type==='mineExpansionConfig')return saveExpansionSettings(actor,a);
 if(['boostCreate','boostGrant','boostServer'].includes(a.type))return adminBoostWrite(actor,a);
 if(a.type==='passConfig'||a.type==='passNewSeason')return adminPassWrite(actor,a);
 const db=database(),op=`admin:${actor}:${a.key}`,prior=await db.prepare('SELECT target FROM admin_audit WHERE id=?').bind(op).first<any>();
 if(prior)return {detail:await adminDetail(actor,prior.target),replayed:true};
 if(a.type==='shopOffer'||a.type==='shopConfig')return adminShopWrite(actor,a);
 const row=await player(a.target);if(row.id==='test:merchant')reject('O balcão do sistema é somente leitura.');
 if(a.expectedVersion!==row.version)reject('Este jogador mudou enquanto você editava. Atualize os dados e revise a alteração.',409);
 const now=Date.now();let s=stateOf(row);await settlePlayer(s,now);const before=structuredClone(s);let changes:any[]=[],operation=a.type;
 if(a.type==='cancelListing'){
  const l=await db.prepare("SELECT * FROM listings WHERE id=? AND seller=? AND realm='test' AND status='active'").bind(a.listingId,row.id).first<any>();if(!l)reject('Anúncio já finalizado.',409);
  returnEscrow(s,l);changes=[{id:l.id,before:'active',after:'cancelled'}];
 }else if(a.type==='restore'){
  const audit=await db.prepare('SELECT * FROM admin_audit WHERE id=? AND target=?').bind(a.auditId,row.id).first<any>();
  if(!audit||audit.action==='restore'||audit.target_version!==row.version)reject('Só é possível desfazer um ajuste antes de qualquer nova alteração ou sincronização do jogador.',409);
  changes=JSON.parse(audit.listing_changes).map((c:any)=>({id:c.id,before:c.after,after:c.before}));
  s=JSON.parse(audit.before_state);migrateState(s);s.lastAt=now;s.onlineUntil=0;if(s.fishing)s.fishing.lastAt=now;if(s.forest)s.forest.lastAt=now;
 }else{
  if(a.type==='reset'){
   const offers=await db.prepare("SELECT id FROM listings WHERE seller=? AND realm='test' AND status='active'").bind(row.id).all();changes=offers.results.map((l:any)=>({id:l.id,before:'active',after:'cancelled'}));
  }
  s=applyAdminChange(s,a,{actor,target:row.id,seed:crypto.randomUUID(),now});
 }
 const checks=['(SELECT version FROM players WHERE id=?)=?'],params:any[]=[row.id,row.version];
 for(const c of changes){checks.push('(SELECT status FROM listings WHERE id=?)=?');params.push(c.id,c.before);}
 const statements=[
  db.prepare(`INSERT INTO transaction_guards(id,ok) VALUES(?,(${checks.join(' AND ')}))`).bind(op,...params),
  db.prepare('UPDATE players SET state=?,name=?,version=version+1 WHERE id=? AND version=?').bind(JSON.stringify(s),s.name,row.id,row.version),
  ...changes.map(c=>db.prepare('UPDATE listings SET status=? WHERE id=? AND status=?').bind(c.after,c.id,c.before)),
  db.prepare('INSERT INTO admin_audit(id,actor,target,action,reason,before_state,after_state,listing_changes,target_version,created) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(op,actor,row.id,operation,a.reason.trim(),JSON.stringify(before),JSON.stringify(s),JSON.stringify(changes),row.version+1,now),
  db.prepare('INSERT INTO ledger(id,player,realm,kind,currency,amount,note,created) VALUES(?,?,?,?,?,?,?,?)').bind(op,row.id,'test','admin','gold',s.gold-before.gold,`Administração: ${operation} · ${a.reason.trim()}`,now)
 ];
 try{await db.batch(statements);}catch{const replay=await db.prepare('SELECT target FROM admin_audit WHERE id=?').bind(op).first<any>();if(replay)return {detail:await adminDetail(actor,replay.target),replayed:true};reject('Uma alteração simultânea impediu o ajuste. Atualize e tente novamente.',409);}
 return {detail:await adminDetail(actor,row.id),auditId:op};
}
