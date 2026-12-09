import {settlePlayer} from './boost-server';
import {getPassConfig} from './pass-server';
import {setPassSeason,recordPassActivity} from './pass-activity.mjs';
import {ensureShop,getUniqueSettings} from './shop-server';
import { env } from '../production/runtime';
import { createState, createPlayerState, applyAction, candidates, ONLINE_LEASE, createMiner, referenceValue, migrateState, releaseTool, GAME_VERSION } from './engine.mjs';
import { RESOURCES } from './catalog.mjs';
import {reserveMarketTools,receiveMarketTools} from './market.mjs';
import {oreLocked} from './ore-sales.mjs';
import {CRYSTALS,ESSENCES} from './relics.mjs';
import {chestItem,reserveMarketChest,receiveMarketChest} from './chests.mjs';
import {FOREST_KINDS} from './forest-catalog.mjs';
import {ensureForest,reserveForestItem,receiveForestItem} from './forest.mjs';
import {FISHING_KINDS} from './fishing-catalog.mjs';
import {ensureFishing,reserveFishingItem,receiveFishingItem} from './fishing.mjs';

type Row = { id: string; realm: string; name: string; state: string; version: number };
export function database(): D1Database { if (!env.DB) throw new Error('Banco de dados indisponível.'); return env.DB; }
const uid = () => crypto.randomUUID();
const fail = (message: string): never => { throw new Error(message); };
export async function loadPlayer(id: string, name: string) {
 const db=database();let row=await db.prepare('SELECT * FROM players WHERE id=? AND realm=?').bind(id,'test').first<Row>();
 if(!row){const s=createPlayerState(id,name);await db.prepare('INSERT OR IGNORE INTO players(id,realm,name,state,version) VALUES(?,?,?,?,0)').bind(id,'test',name,JSON.stringify(s)).run();row=await db.prepare('SELECT * FROM players WHERE id=?').bind(id).first<Row>();}
 if(!row)throw new Error('Não foi possível criar sua expedição.');return row;
}
export async function seedMarket() {
 const db=database(),id='test:merchant';const s=createState(id,'Balcão de teste');s.onlineUntil=0;s.lastAt=Date.now();s.lumita=500000;s.gold=500000;s.miners[0].active=false;
 await db.prepare('INSERT OR IGNORE INTO players(id,realm,name,state,version) VALUES(?,?,?,?,0)').bind(id,'test','Balcão de teste',JSON.stringify(s)).run();
 // Explicit demo offers, never presented as real player activity.
 await db.batch([1,3,5].map((ore,i)=>db.prepare('INSERT OR IGNORE INTO listings(id,realm,seller,seller_name,kind,item,quantity,price,currency,status,created) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(`demo-ore-${ore}`,'test',id,'Balcão de teste','ore',JSON.stringify({ore}),50,[75,10,25][i],i===0?'gold':'lumita','active',Date.now())));
}
function writeState(db:D1Database,id:string,s:any,version:number){return db.prepare('UPDATE players SET state=?,version=version+1 WHERE id=? AND version=?').bind(JSON.stringify(s),id,version);}
function ledger(db:D1Database,id:string,player:string,kind:string,currency:string,amount:number,note:string,now:number){return db.prepare('INSERT INTO ledger(id,player,realm,kind,currency,amount,note,created) VALUES(?,?,?,?,?,?,?,?)').bind(id,player,'test',kind,currency,amount,note,now);}
function guard(db:D1Database,id:string,checks:string,params:any[]){return db.prepare(`INSERT INTO transaction_guards(id,ok) VALUES(?,(${checks}))`).bind(id,...params);}
export async function synchronize(id:string,name:string,close=false){
 const db=database(),passConfig=await getPassConfig();for(let attempt=0;attempt<5;attempt++){
  const row=await loadPlayer(id,name),s=JSON.parse(row.state),now=Date.now();setPassSeason(s,passConfig);const summary=await settlePlayer(s,now);
  migrateState(s); // Newly granted starter tools do not produce retrospective loot.
  s.onlineUntil=s.adminSuspended?0:close?now:now+ONLINE_LEASE;
  const result=await writeState(db,id,s,row.version).run();if(result.meta.changes)return{state:s,summary,candidates:candidates(s,now),now,gameVersion:GAME_VERSION};
 }throw new Error('Sua expedição está sincronizando em outra aba. Tente novamente.');
}
export async function action(id:string,name:string,a:any){
 const db=database();if(typeof a.key!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(a.key))fail('Identificador de operação inválido.');
 const op=`${id}:${a.key}`,now=Date.now(),chestSeed=a.type==='openChest'||a.type==='fishing.openChest'||a.type==='forest.openChest'?uid():undefined;
 const passConfig=await getPassConfig();
 const uniqueConfig=a.type==='openChest'&&a.family==='unique'?await getUniqueSettings():undefined;
 for(let attempt=0;attempt<5;attempt++){
  if(await db.prepare('SELECT id FROM ledger WHERE id=?').bind(op).first())return synchronize(id,name);
  if(uniqueConfig&&a.rewardVersion!==uniqueConfig.version)fail('O conteúdo do Baú Único mudou. Atualize as recompensas antes de abrir.');
  const row=await loadPlayer(id,name),s=JSON.parse(row.state);if(s.adminSuspended)fail('Esta expedição está suspensa pela administração.');setPassSeason(s,passConfig);const summary=await settlePlayer(s,now);migrateState(s);s.onlineUntil=now+ONLINE_LEASE;
  const stmts:D1PreparedStatement[]=[];let note='Alteração na expedição',currency='gold',amount=0;
  const ownGuard=()=>String(a.type).startsWith('forest.')?guard(db,op,"SELECT (SELECT version FROM players WHERE id=?)=? AND COALESCE((SELECT version FROM shop_settings WHERE id='forest'),0)=?",[id,row.version,s.forest.settings.version]):uniqueConfig?guard(db,op,"SELECT (SELECT version FROM players WHERE id=?)=? AND (SELECT version FROM shop_settings WHERE id='unique-chest')=?",[id,row.version,uniqueConfig.version]):guard(db,op,'SELECT version=? FROM players WHERE id=?',[row.version,id]);
  if(a.type==='list'){
   if(!['gold','lumita'].includes(a.currency)||!Number.isSafeInteger(a.price)||a.price<1||a.price>1e12)fail('Preço inválido.');
   if((await db.prepare("SELECT count(*) n FROM listings WHERE seller=? AND status='active'").bind(id).first<{n:number}>())!.n>=50)fail('Limite de cinquenta anúncios ativos.');
   let item:any,qty=1;
   if(a.kind==='ore'){
    const ore=Number(a.ore);qty=Number(a.quantity);if(!RESOURCES[ore-1]||!Number.isSafeInteger(qty)||qty<1||qty>(s.ores[ore]||0))fail('Quantidade indisponível.');if(oreLocked(s,ore))fail('Material travado. Destrave-o no inventário antes de anunciar.');s.ores[ore]-=qty;item={ore};
   }else if(a.kind==='miner'){
    const m=s.miners.find((m:any)=>m.id===a.id);if(!m||m.listed||m.active||s.miners.filter((m:any)=>!m.listed).length<2)fail('Coloque um minerador na reserva e mantenha outro disponível na expedição.');
    releaseTool(s,m);m.listed=true;item=structuredClone(m);
   }else if(a.kind==='tool'){
    qty=Number(a.quantity);item=reserveMarketTools(s,Number(a.tier),qty,a.toolId);
   }else if(FOREST_KINDS.includes(a.kind)){
    qty=a.quantity;item=reserveForestItem(s,a.kind,a.itemId||a.id,qty);
   }else if(FISHING_KINDS.includes(a.kind)){
    qty=a.quantity;item=reserveFishingItem(s,a.kind,a.itemId||a.id,qty);
   }else if(chestItem(a.kind)){
    if(a.itemId==='unique-chest'&&a.currency!=='lumita')fail('O Baú Único só pode ser anunciado por Lumita.');qty=a.quantity;item=reserveMarketChest(s,a.kind,qty,a.itemId);
   }else if(a.kind==='crystal'||a.kind==='essence'){
    const catalog=a.kind==='crystal'?CRYSTALS:ESSENCES,stock=a.kind==='crystal'?s.crystals:s.essences;qty=Number(a.quantity);
    if(!catalog.some(t=>t.id===a.itemId)||!Number.isSafeInteger(qty)||qty<1||qty>1000000||qty>(stock[a.itemId]||0))fail('Relíquia ou quantidade indisponível.');
    stock[a.itemId]-=qty;item={id:a.itemId};
   }else fail('Item inválido.');
   const listingId=uid();stmts.push(ownGuard(),writeState(db,id,s,row.version),db.prepare('INSERT INTO listings(id,realm,seller,seller_name,kind,item,quantity,price,currency,status,created) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(listingId,'test',id,s.name,a.kind,JSON.stringify(item),qty,a.price,a.currency,'active',now));note='Anúncio criado';
  }else if(a.type==='buy'||a.type==='cancel'){
   const l=await db.prepare("SELECT * FROM listings WHERE id=? AND realm='test' AND status='active'").bind(a.id).first<any>();if(!l)fail('Este anúncio já foi comprado ou retirado.');
   const item=JSON.parse(l.item);
   if(a.type==='cancel'){
    if(l.seller!==id)fail('Você não pode retirar este anúncio.');
    if(l.kind==='ore')s.ores[item.ore]=(s.ores[item.ore]||0)+l.quantity;
    else if(FOREST_KINDS.includes(l.kind))receiveForestItem(s,l.kind,item,l.quantity);
    else if(FISHING_KINDS.includes(l.kind))receiveFishingItem(s,l.kind,item,l.quantity);
    else if(l.kind==='tool')receiveMarketTools(s,item,l.quantity);
    else if(chestItem(l.kind))receiveMarketChest(s,l.kind,item,l.quantity);
    else if(l.kind==='crystal'||l.kind==='essence'){const stock=l.kind==='crystal'?s.crystals:s.essences;stock[item.id]=(stock[item.id]||0)+l.quantity;}
    else if(l.kind==='miner'){const m=s.miners.find((m:any)=>m.id===item.id);if(m)m.listed=false;}
    else fail('Categoria de anúncio inválida.');
    stmts.push(guard(db,op,"SELECT (SELECT version FROM players WHERE id=?)=? AND (SELECT status FROM listings WHERE id=?)='active'",[id,row.version,l.id]),writeState(db,id,s,row.version),db.prepare("UPDATE listings SET status='cancelled' WHERE id=?").bind(l.id));note='Anúncio retirado';
   }else{
    if(l.kind==='miner'&&s.tutorial&&s.tutorial.step!=='done'&&!s.tutorial.minerId)fail('Abra primeiro o baú gratuito do tutorial.');if(l.seller===id)fail('Você não pode comprar seu próprio anúncio.');if(s[l.currency]<l.price)fail('Saldo insuficiente.');
    const seller=await loadPlayer(l.seller,l.seller_name),ss=JSON.parse(seller.state);await settlePlayer(ss,now);migrateState(ss);s[l.currency]-=l.price;const fee=Math.ceil(l.price*.05);ss[l.currency]+=l.price-fee;
    if(l.kind==='ore')s.ores[item.ore]=(s.ores[item.ore]||0)+l.quantity;
    else if(FOREST_KINDS.includes(l.kind)){receiveForestItem(s,l.kind,item,l.quantity);if(l.kind==='lumberjack'){const sf=ensureForest(ss);sf.workers=sf.workers.filter((m:any)=>m.id!==item.worker.id);}}
    else if(FISHING_KINDS.includes(l.kind)){
     receiveFishingItem(s,l.kind,item,l.quantity);
     if(l.kind==='fisher'){const sf=ensureFishing(ss);sf.fishers=sf.fishers.filter((m:any)=>m.id!==item.fisher.id);}
    }
    else if(l.kind==='tool')receiveMarketTools(s,item,l.quantity);
    else if(chestItem(l.kind))receiveMarketChest(s,l.kind,item,l.quantity);
    else if(l.kind==='crystal'||l.kind==='essence'){const stock=l.kind==='crystal'?s.crystals:s.essences;stock[item.id]=(stock[item.id]||0)+l.quantity;}
    else if(l.kind==='miner'){const m=ss.miners.find((m:any)=>m.id===item.id&&m.listed);if(!m||s.miners.some((x:any)=>x.id===m.id))fail('Minerador indisponível.');ss.miners=ss.miners.filter((x:any)=>x.id!==m.id);m.listed=false;m.active=false;m.progress=0;s.miners.push(m);recordPassActivity(s,{hired:1},now);}
    else fail('Categoria de anúncio inválida.');
    stmts.push(guard(db,op,"SELECT (SELECT version FROM players WHERE id=?)=? AND (SELECT version FROM players WHERE id=?)=? AND (SELECT status FROM listings WHERE id=?)='active'",[id,row.version,l.seller,seller.version,l.id]),writeState(db,id,s,row.version),writeState(db,l.seller,ss,seller.version),db.prepare("UPDATE listings SET status='sold' WHERE id=?").bind(l.id),ledger(db,`${op}:seller`,l.seller,'sale',l.currency,l.price-fee,`Venda concluída; taxa ${fee}`,now));
    note='Compra no mercado';currency=l.currency;amount=-l.price;
   }
  }else if(a.type==='forest.lock'){
   applyAction(s,a,now);
   if(a.locked){const offers=(await db.prepare("SELECT id,item,quantity FROM listings WHERE seller=? AND realm='test' AND kind='wood' AND status='active'").bind(id).all()).results as any[];for(const offer of offers.filter(l=>JSON.parse(l.item).id===a.woodId)){receiveForestItem(s,'wood',JSON.parse(offer.item),offer.quantity);stmts.push(db.prepare("UPDATE listings SET status='cancelled' WHERE id=? AND status='active'").bind(offer.id));}}
   stmts.unshift(ownGuard());stmts.push(writeState(db,id,s,row.version));note='Proteção das madeiras atualizada';
  }else if(a.type==='fishing.lock'){
   applyAction(s,a,now);
   if(a.locked){const offers=(await db.prepare("SELECT id,item,quantity FROM listings WHERE seller=? AND realm='test' AND kind='fish' AND status='active'").bind(id).all()).results as any[];for(const offer of offers.filter(l=>JSON.parse(l.item).id===a.fishId)){receiveFishingItem(s,'fish',JSON.parse(offer.item),offer.quantity);stmts.push(db.prepare("UPDATE listings SET status='cancelled' WHERE id=? AND status='active'").bind(offer.id));}}
   stmts.unshift(ownGuard());stmts.push(writeState(db,id,s,row.version));note='Proteção dos peixes atualizada';
  }else if(a.type==='oreLock'){
   applyAction(s,a,now);
   if(a.locked){
    const offers=(await db.prepare("SELECT id,item,quantity FROM listings WHERE seller=? AND realm='test' AND kind='ore' AND status='active'").bind(id).all()).results as any[];
    for(const offer of offers.filter(l=>JSON.parse(l.item).ore===a.ore)){
     s.ores[a.ore]=(s.ores[a.ore]||0)+offer.quantity;
     stmts.push(db.prepare("UPDATE listings SET status='cancelled' WHERE id=? AND status='active'").bind(offer.id));
    }
   }
   stmts.unshift(ownGuard());stmts.push(writeState(db,id,s,row.version));note=a.locked?'Material travado; anúncios ativos devolvidos':'Material destravado';
  }else if(a.type==='deposit'||a.type==='withdraw'){
   const value=Number(a.amount);if(a.realm&&a.realm!=='test')fail('O mundo com dinheiro real está desativado.');
   if(!Number.isSafeInteger(value)||value<(a.type==='deposit'?1000:2000)||value>50000)fail('Use um valor entre o mínimo exibido e 50.000 Lumitas.');
   if(a.type==='withdraw'&&s.lumita<value)fail('Lumita insuficiente.');
   if(a.type==='deposit'&&s.demoDepositUsed>=50000)fail('Limite de 50.000 Lumitas de teste por expedição atingido.');
   if(a.type==='deposit'){if(s.demoDepositUsed+value>50000)fail('Este depósito ultrapassa o limite da simulação.');s.demoDepositUsed+=value;s.lumita+=value;}else s.lumita-=value;
   currency='lumita';amount=a.type==='deposit'?value:-value;note=a.type==='deposit'?'Depósito fictício confirmado':'Saque fictício concluído';
   stmts.push(ownGuard(),writeState(db,id,s,row.version),db.prepare('INSERT INTO payments(id,player,realm,kind,amount,status,created) VALUES(?,?,?,?,?,?,?)').bind(op,id,'test',a.type,value,'simulated',now));
  }else{currency=['buySlot','fishing.buySlot','forest.buySlot'].includes(a.type)&&a.currency==='lumita'?'lumita':'gold';const before=s[currency];applyAction(s,a,now,{chestSeed,uniqueSettings:uniqueConfig});amount=s[currency]-before;stmts.push(ownGuard(),writeState(db,id,s,row.version));note=({openChest:'Baú aberto · recompensa recebida',acknowledgeChest:'Prêmio do baú revelado',buySlot:'Espaço de equipe comprado',assign:'Carta equipada na equipe',unlockDepth:'Profundidade liberada por materiais',craft:'Picareta fabricada',craftUnique:'Picareta única forjada',enchant:'Tentativa de encantamento',hire:'Contrato assinado',sellOre:'Venda à loja',sellAllOres:'Venda de todos os materiais destravados',retire:'Minerador dispensado',daily:'Suprimentos diários'} as any)[a.type]||'Expedição atualizada';}
  stmts.push(ledger(db,op,id,a.type,currency,amount,note,now));
  try{await db.batch(stmts);return{state:s,summary,candidates:candidates(s,now),now,gameVersion:GAME_VERSION};}catch(error){if(attempt===4)throw new Error('A operação encontrou uma alteração simultânea. Atualize e tente novamente.');}
 }
}
export async function market(){await seedMarket();return(await database().prepare("SELECT * FROM listings WHERE realm='test' AND status='active' ORDER BY created DESC LIMIT 200").all()).results.map((l:any)=>({...l,item:JSON.parse(l.item)}));}
export async function history(id:string){return(await database().prepare('SELECT kind,currency,amount,note,created FROM ledger WHERE player=? ORDER BY created DESC LIMIT 60').bind(id).all()).results;}
