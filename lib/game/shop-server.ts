import {getExpansionSettings} from './expansion-server';
import {settlePlayer} from './boost-server';
import {database,loadPlayer,synchronize} from './server';
import {isAdminUser} from './admin-access';
import {validateShopOffer,grantShopPurchase,shopOfferContains} from './shop.mjs';
import {env} from '../production/runtime';
import {coverObjectKey} from './shop-covers.mjs';
import {DEFAULT_UNIQUE_CHEST,validateUniqueSettings} from './unique-chest.mjs';
import {migrateState,candidates,ONLINE_LEASE,GAME_VERSION} from './engine.mjs';
export class ShopError extends Error {constructor(message:string,public status=400){super(message);}}
const reject=(message:string,status=400):never=>{throw new ShopError(message,status);};
let ready:Promise<unknown>|undefined;
export async function ensureShop(){
 if(!ready){const db=database();ready=db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS shop_offers (id TEXT PRIMARY KEY,realm TEXT NOT NULL,title TEXT NOT NULL,description TEXT NOT NULL,kind TEXT NOT NULL,item TEXT NOT NULL,quantity INTEGER NOT NULL,price INTEGER NOT NULL,currency TEXT NOT NULL,stock INTEGER NOT NULL,active INTEGER NOT NULL,featured INTEGER NOT NULL,sort INTEGER NOT NULL,version INTEGER NOT NULL,sold INTEGER NOT NULL DEFAULT 0,archived INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL,updated INTEGER NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS shop_settings (id TEXT PRIMARY KEY,config TEXT NOT NULL,version INTEGER NOT NULL,updated INTEGER NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS shop_orders (id TEXT PRIMARY KEY,player TEXT NOT NULL,player_name TEXT NOT NULL,offer_id TEXT NOT NULL,title TEXT NOT NULL,kind TEXT NOT NULL,delivered TEXT NOT NULL,packs INTEGER NOT NULL,quantity INTEGER NOT NULL,currency TEXT NOT NULL,total INTEGER NOT NULL,created INTEGER NOT NULL)'),
  db.prepare('CREATE INDEX IF NOT EXISTS shop_orders_player ON shop_orders(player,created)'),
  db.prepare('CREATE TABLE IF NOT EXISTS shop_audit (id TEXT PRIMARY KEY,actor TEXT NOT NULL,subject TEXT NOT NULL,action TEXT NOT NULL,reason TEXT NOT NULL,before_json TEXT NOT NULL,after_json TEXT NOT NULL,created INTEGER NOT NULL)'),
  db.prepare('INSERT OR IGNORE INTO shop_settings(id,config,version,updated) VALUES(?,?,1,?)').bind('unique-chest',JSON.stringify(DEFAULT_UNIQUE_CHEST),Date.now()),
  db.prepare('INSERT OR IGNORE INTO shop_offers(id,realm,title,description,kind,item,quantity,price,currency,stock,active,featured,sort,version,sold,archived,created,updated) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,1,0,0,?,?)').bind('official-unique-chest','test','Baú Único','Oito exclusivos, Ouro, chaves ou baús. Uma recompensa por abertura, sem chave.','chest',JSON.stringify({catalogKey:'chest:unique-chest'}),1,1000,'lumita',-1,1,1,0,Date.now(),Date.now())
 ]).catch(e=>{ready=undefined;throw e;});}await ready;
}
const offerData=(o:any)=>({...o,item:JSON.parse(o.item)});
export async function getUniqueSettings(){await ensureShop();const row=await database().prepare("SELECT * FROM shop_settings WHERE id='unique-chest'").first<any>();return {...JSON.parse(row.config),version:row.version};}
export async function publicShop(player:string){await ensureShop();const db=database();const [offers,orders,uniqueSettings]=await Promise.all([
 db.prepare("SELECT * FROM shop_offers WHERE realm='test' AND active=1 AND archived=0 ORDER BY featured DESC,sort,created DESC LIMIT 500").all(),
 db.prepare('SELECT id,title,kind,packs,quantity,currency,total,created FROM shop_orders WHERE player=? ORDER BY created DESC LIMIT 30').bind(player).all(),getUniqueSettings()
]);return {offers:offers.results.map(offerData),orders:orders.results,uniqueSettings,expansionSettings:await getExpansionSettings()};}
export async function adminShopData(actor:string){
 if(!isAdminUser(actor))reject('Acesso exclusivo do administrador principal.',403);await ensureShop();const db=database();
 const [offers,orders,audit,uniqueSettings,stats]=await Promise.all([
  db.prepare("SELECT * FROM shop_offers WHERE realm='test' ORDER BY archived,sort,created DESC LIMIT 500").all(),
  db.prepare('SELECT id,player,player_name,offer_id,title,packs,quantity,currency,total,created FROM shop_orders ORDER BY created DESC LIMIT 50').all(),
  db.prepare('SELECT id,actor,subject,action,reason,created FROM shop_audit ORDER BY created DESC LIMIT 30').all(),getUniqueSettings(),db.prepare("SELECT coalesce(sum(packs),0) packs,coalesce(sum(CASE WHEN currency='gold' THEN total ELSE 0 END),0) gold,coalesce(sum(CASE WHEN currency='lumita' THEN total ELSE 0 END),0) lumita FROM shop_orders").first()
 ]);return {offers:offers.results.map(offerData),orders:orders.results,audit:audit.results,uniqueSettings,stats,expansionSettings:await getExpansionSettings()};
}
function operationKey(actor:string,key:any){if(typeof key!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(key))reject('Identificador de operação inválido.');return `${actor}:${key}`;}
export async function adminShopWrite(actor:string,a:any){
 if(!isAdminUser(actor))reject('Acesso exclusivo do administrador principal.',403);await ensureShop();const db=database(),id=`shop-admin:${operationKey(actor,a.key)}`,now=Date.now();
 if(typeof a.reason!=='string'||a.reason.trim().length<3||a.reason.trim().length>300)reject('Informe um motivo de 3 a 300 caracteres.');
 if(await db.prepare('SELECT id FROM shop_audit WHERE id=?').bind(id).first())return {shop:await adminShopData(actor),replayed:true};
 let before:any=null,after:any,subject:string='',statements:D1PreparedStatement[]=[];
 if(a.type==='shopConfig'){
  before=await getUniqueSettings();if(a.expectedVersion!==before.version)reject('As recompensas mudaram. Atualize antes de salvar.',409);
  const config=validateUniqueSettings(a.config);after={...config,version:before.version+1};subject='unique-chest';
  statements=[db.prepare("INSERT INTO transaction_guards(id,ok) VALUES(?,(SELECT version=? FROM shop_settings WHERE id='unique-chest'))").bind(id,before.version),db.prepare("UPDATE shop_settings SET config=?,version=version+1,updated=? WHERE id='unique-chest' AND version=?").bind(JSON.stringify(config),now,before.version)];
 }else if(a.type==='shopOffer'){
  const v=validateShopOffer(a.offer);subject=a.id||crypto.randomUUID();
  if(v.item.cover){const bucket=(env as unknown as {BUCKET?:R2Bucket}).BUCKET,key=coverObjectKey(v.item.cover.split('/').at(-1));if(!bucket||!key||!await bucket.head(key))reject('Envie uma capa válida antes de salvar a oferta.');}
  if(typeof subject!=='string'||subject.length>100)reject('Oferta inválida.');
  before=await db.prepare("SELECT * FROM shop_offers WHERE id=? AND realm='test'").bind(subject).first<any>();
  if(a.id&&!before)reject('Oferta não encontrada.',404);if(before&&(a.expectedVersion!==before.version||a.expectedSold!==before.sold))reject('Esta oferta recebeu compras ou foi alterada. Atualize e revise o estoque.',409);
  if(!before&&(await db.prepare("SELECT count(*) n FROM shop_offers WHERE realm='test'").first<any>())!.n>=500)reject('Limite de 500 ofertas da loja atingido.');
  after={id:subject,...v,version:(before?.version||0)+1,archived:typeof a.archived==='boolean'?(a.archived?1:0):before?.archived||0};
  if(before)statements=[db.prepare('INSERT INTO transaction_guards(id,ok) VALUES(?,(SELECT version=? AND sold=? FROM shop_offers WHERE id=?))').bind(id,before.version,before.sold,subject),db.prepare('UPDATE shop_offers SET title=?,description=?,kind=?,item=?,quantity=?,price=?,currency=?,stock=?,active=?,featured=?,sort=?,version=version+1,archived=?,updated=? WHERE id=?').bind(v.title,v.description,v.kind,JSON.stringify(v.item),v.quantity,v.price,v.currency,v.stock,v.active,v.featured,v.sort,after.archived,now,subject)];
  else statements=[db.prepare('INSERT INTO shop_offers(id,realm,title,description,kind,item,quantity,price,currency,stock,active,featured,sort,version,sold,archived,created,updated) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,1,0,0,?,?)').bind(subject,'test',v.title,v.description,v.kind,JSON.stringify(v.item),v.quantity,v.price,v.currency,v.stock,v.active,v.featured,v.sort,now,now)];
 }else reject('Operação da loja inválida.');
 statements.push(db.prepare('INSERT INTO shop_audit(id,actor,subject,action,reason,before_json,after_json,created) VALUES(?,?,?,?,?,?,?,?)').bind(id,actor,subject,a.type,a.reason.trim(),JSON.stringify(before),JSON.stringify(after),now));
 try{await db.batch(statements);}catch{if(await db.prepare('SELECT id FROM shop_audit WHERE id=?').bind(id).first())return {shop:await adminShopData(actor),replayed:true};reject('Uma compra ou edição simultânea impediu o ajuste. Atualize a loja.',409);}
 return {shop:await adminShopData(actor),offerId:a.type==='shopOffer'?subject:undefined};
}
export async function buyShop(player:string,name:string,a:any){
 await ensureShop();const db=database(),op=operationKey(player,a.key),seed=crypto.randomUUID(),now=Date.now();
 for(let attempt=0;attempt<5;attempt++){
  const prior=await db.prepare('SELECT * FROM shop_orders WHERE id=? AND player=?').bind(op,player).first<any>();if(prior)return {...await synchronize(player,name),order:prior};
  if(await db.prepare('SELECT id FROM ledger WHERE id=?').bind(op).first())reject('Esta operação já foi usada. Atualize a loja.',409);
  const raw=await db.prepare("SELECT * FROM shop_offers WHERE id=? AND realm='test' AND active=1 AND archived=0").bind(typeof a.id==='string'?a.id:'').first<any>();if(!raw)reject('Esta oferta não está mais disponível.',409);
  if(a.version!==raw.version)reject('O preço ou o conteúdo mudou. Atualize a loja antes de comprar.',409);
  const offer=offerData(raw),row=await loadPlayer(player,name),state=JSON.parse(row.state),summary=await settlePlayer(state,now);migrateState(state);state.onlineUntil=now+ONLINE_LEASE;
  const unique=shopOfferContains(offer,'chest:unique-chest'),settings=unique?await getUniqueSettings():null;if(unique&&a.rewardVersion!==settings.version)reject('O conteúdo do Baú Único mudou. Revise as recompensas antes de comprar.',409);
  const grant=grantShopPurchase(state,offer,a.packs,seed,now),q=grant.quote;
  const checks=["(SELECT version FROM players WHERE id=?)=?","(SELECT version FROM shop_offers WHERE id=?)=?","(SELECT active=1 AND archived=0 AND (stock=-1 OR stock>=?) FROM shop_offers WHERE id=?)"],params:any[]=[player,row.version,raw.id,raw.version,q.packs,raw.id];
  if(unique){checks.push("(SELECT version FROM shop_settings WHERE id='unique-chest')=?");params.push(settings.version);}
  const order={id:op,player,offer_id:raw.id,title:raw.title,kind:raw.kind,packs:q.packs,quantity:q.units,currency:q.currency,total:q.total,created:now};
  try{await db.batch([
   db.prepare(`INSERT INTO transaction_guards(id,ok) VALUES(?,(${checks.join(' AND ')}))`).bind(op,...params),
   db.prepare('UPDATE players SET state=?,version=version+1 WHERE id=? AND version=?').bind(JSON.stringify(grant.state),player,row.version),
   db.prepare('UPDATE shop_offers SET stock=CASE WHEN stock=-1 THEN -1 ELSE stock-? END,sold=sold+? WHERE id=?').bind(q.packs,q.packs,raw.id),
   db.prepare('INSERT INTO shop_orders(id,player,player_name,offer_id,title,kind,delivered,packs,quantity,currency,total,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(op,player,grant.state.name,raw.id,raw.title,raw.kind,JSON.stringify(grant.delivered),q.packs,q.units,q.currency,q.total,now),
   db.prepare('INSERT INTO ledger(id,player,realm,kind,currency,amount,note,created) VALUES(?,?,?,?,?,?,?,?)').bind(op,player,'test','shopBuy',q.currency,-q.total,`Loja oficial: ${q.units} × ${raw.title}`,now)
  ]);return {state:grant.state,summary,candidates:candidates(grant.state,now),now,gameVersion:GAME_VERSION,order};}
  catch{if(attempt===4)reject('A oferta foi comprada ou alterada ao mesmo tempo. Atualize a loja.',409);}
 }
}
