import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import {RESOURCES} from '../../lib/game/catalog.mjs';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw new Error('Integration fixtures may only target a local Worker.');
const prefix=`qa-${randomUUID().slice(0,8)}`;
async function call(user,a,path='/api/game'){
 const r=await fetch(base+path,{method:a?'POST':'GET',headers:{'oai-authenticated-user-id':`${prefix}-${user}`,'oai-authenticated-user-email':`${user}@sites.test`,'Content-Type':'application/json',Origin:base},body:a?JSON.stringify({key:randomUUID(),...a}):undefined,signal:AbortSignal.timeout(15000)});
 return {status:r.status,...await r.json()};
}
test('anonymous APIs deny access and real-money operations stay disabled',async()=>{
 const r=await fetch(base+'/api/game');assert.equal(r.status,401);await r.arrayBuffer();
 const p=await call('a',{type:'deposit'},'/api/payments');assert.equal(p.status,403);
});
test('duplicate and concurrent deposits credit once and survive retries',async()=>{
 const s=await call('deposit');const key=randomUUID();const results=await Promise.all([call('deposit',{type:'deposit',amount:1000,key}),call('deposit',{type:'deposit',amount:1000,key})]);
 assert.ok(results.every(r=>r.status===200));const after=await call('deposit');assert.equal(after.state.lumita,s.state.lumita+1000);assert.equal(after.state.demoDepositUsed,1000);
 const again=await call('deposit',{type:'deposit',amount:1000,key});assert.equal(again.state.lumita,after.state.lumita);
 const before=after.state.lumita;assert.equal((await call('deposit',{type:'withdraw',amount:before+2000})).status,400);assert.equal((await call('deposit',{type:'deposit',amount:-1000})).status,400);assert.equal((await call('deposit')).state.lumita,before);
});

test('slot purchases charge Lumita once under retries, reject stale prices and persist card placement',async()=>{
 const start=await call('slots');assert.equal(start.state.teamSlots.length,20);assert.equal(start.state.goldSlots,0);assert.equal(start.state.lumitaSlots,0);
 const key=randomUUID(),a={type:'buySlot',currency:'lumita',slot:10,key};
 const results=await Promise.all([call('slots',a),call('slots',a)]);assert.ok(results.every(r=>r.status===200));
 let after=await call('slots');assert.equal(after.state.lumita,start.state.lumita-250);assert.equal(after.state.lumitaSlots,1);
 assert.equal((await call('slots',{type:'buySlot',currency:'lumita',slot:10})).status,400);
 const id=after.state.miners[0].id;
 assert.equal((await call('slots',{type:'assign',id,slot:3})).status,400);
 assert.equal((await call('slots',{type:'assign',id,slot:10})).status,200);
 after=await call('slots');assert.equal(after.state.teamSlots[10],id);assert.equal(after.state.teamSlots[0],null);
 const ledger=(await call('slots',null,'/api/game?section=history')).history.filter(h=>h.kind==='buySlot');
 assert.equal(ledger.length,1);assert.equal(ledger[0].currency,'lumita');assert.equal(ledger[0].amount,-250);
});
test('two buyers cannot buy the same item and fees burn exactly once',async()=>{
 await call('seller');await call('buyer-a');await call('buyer-b');
 const offers=await call('seller',null,'/api/game?section=market');
 const demo=offers.listings.find(l=>l.id==='demo-ore-1');
 assert.ok(demo,'Run these fixtures on an isolated fresh integration database.');
 assert.equal((await call('seller',{type:'buy',id:demo.id})).status,200);
 assert.equal((await call('seller',{type:'list',kind:'ore',ore:1,quantity:10,price:50,currency:'gold'})).status,200);
 const market=await call('seller',null,'/api/game?section=market'),listing=market.listings.find(l=>l.seller===`${prefix}-seller`);
 const before=await Promise.all(['seller','buyer-a','buyer-b'].map(u=>call(u)));const totalBefore=before.reduce((n,r)=>n+r.state.gold,0);
 const results=await Promise.all(['buyer-a','buyer-b'].map(u=>call(u,{type:'buy',id:listing.id})));
 assert.equal(results.filter(r=>r.status===200).length,1);assert.equal(results.filter(r=>r.status===400).length,1);
 const after=await Promise.all(['seller','buyer-a','buyer-b'].map(u=>call(u)));assert.equal(after.reduce((n,r)=>n+r.state.gold,0),totalBefore-3);
 const winner=results.findIndex(r=>r.status===200)+1;assert.ok(after[winner].state.ores[1]>=10);
 assert.ok(!(await call('seller',null,'/api/game?section=market')).listings.some(l=>l.id===listing.id));
 const own=await call('seller',{type:'list',kind:'ore',ore:1,quantity:5,price:20,currency:'gold'});assert.equal(own.status,200);
 const listed=(await call('seller',null,'/api/game?section=market')).listings.find(l=>l.seller===`${prefix}-seller`);assert.equal((await call('seller',{type:'buy',id:listed.id})).status,400);
 const held=(await call('seller')).state.ores[1];assert.equal((await call('seller',{type:'cancel',id:listed.id})).status,200);assert.ok((await call('seller')).state.ores[1]>=held+5);
});
test('miner trade preserves identity, growth, XP and reserves the last available worker',async()=>{
 await call('miner-seller');await call('miner-buyer');await call('miner-seller',{type:'daily'});
 for(const ore of[3,5]){assert.equal((await call('miner-seller',{type:'buy',id:`demo-ore-${ore}`})).status,200);assert.equal((await call('miner-seller',{type:'sellOre',ore,quantity:50})).status,200);}
 let s=await call('miner-seller');const candidate=s.candidates.filter(c=>c.rarity===0).sort((a,b)=>a.cost-b.cost)[0];assert.equal((await call('miner-seller',{type:'hire',id:candidate.id})).status,200);
 s=await call('miner-seller');const miner=s.state.miners.find(m=>m.id===candidate.id);assert.equal((await call('miner-seller',{type:'list',kind:'miner',id:miner.id,price:100,currency:'lumita'})).status,200);
 const starter=s.state.miners.find(m=>m.id!==miner.id);await call('miner-seller',{type:'active',id:starter.id});
 assert.equal((await call('miner-seller',{type:'list',kind:'miner',id:starter.id,price:10,currency:'gold'})).status,400);
 assert.equal((await call('miner-seller',{type:'retire',id:starter.id})).status,400);
 const listing=(await call('miner-buyer',null,'/api/game?section=market')).listings.find(l=>l.seller===`${prefix}-miner-seller`);
 const before=(await call('miner-buyer')).state.lumita;const result=await call('miner-buyer',{type:'buy',id:listing.id});assert.equal(result.status,200);assert.equal(result.state.lumita,before-100);
 const transferred=result.state.miners.find(m=>m.id===miner.id);for(const k of['seed','level','xp','history','growth','base'])assert.deepEqual(transferred[k],miner[k]);assert.equal(transferred.active,false);assert.equal(transferred.listed,false);
 assert.equal((await call('miner-seller')).state.miners.length,1);
});

test('batch forging is charged once and exact pickaxe items survive equip and unequip',async()=>{
 await call('seller',{type:'daily'});
 const deadline=Date.now()+12000;while(!(await call('seller')).state.minedOres?.[1]){assert.ok(Date.now()<deadline,'first stone must be mined to reveal the forge');await new Promise(resolve=>setTimeout(resolve,300));}
 const before=await call('seller');assert.ok(before.state.ores[1]>=16);
 const key=randomUUID(),a={type:'craft',tier:0,quantity:2,key};
 const results=await Promise.all([call('seller',a),call('seller',a)]);assert.ok(results.every(r=>r.status===200));
 let after=await call('seller');assert.equal(after.state.tools.length,before.state.tools.length+2);assert.equal(after.state.gold,before.state.gold-100);
 assert.equal(after.state.ores[1],before.state.ores[1]-16);assert.equal(new Set(after.state.tools.map(t=>t.id)).size,after.state.tools.length);
 const tool=after.state.tools.at(-1),miner=after.state.miners[0];
 let equipped=await call('seller',{type:'equip',id:miner.id,toolId:tool.id});assert.equal(equipped.status,200);assert.equal(equipped.state.miners[0].toolId,tool.id);
 let removed=await call('seller',{type:'equip',id:miner.id,toolId:null});assert.equal(removed.status,200);assert.ok(removed.state.tools.some(t=>t.id===tool.id));
 assert.equal((await call('seller',{type:'craft',tier:0,quantity:0})).status,400);
 const saved=await call('seller');assert.equal(saved.state.miners[0].tool,null);assert.ok(saved.state.tools.some(t=>t.id===tool.id));
});

test('pickaxe listings reserve exact items once, reject unauthorized cancellation and restore the lot',async()=>{
 const before=(await call('seller')).state,ids=before.tools.slice(0,2).map(t=>t.id),key=randomUUID();
 const a={type:'list',kind:'tool',tier:0,quantity:2,price:100,currency:'gold',key};
 const results=await Promise.all([call('seller',a),call('seller',a)]);assert.ok(results.every(r=>r.status===200));
 const offers=(await call('seller',null,'/api/game?section=market')).listings.filter(l=>l.seller===`${prefix}-seller`&&l.kind==='tool');assert.equal(offers.length,1);
 const l=offers[0];assert.deepEqual(l.item.tools.map(t=>t.id),ids);assert.equal(l.currency,'gold');
 const held=(await call('seller')).state;assert.equal(held.tools.length,before.tools.length-2);
 assert.equal((await call('seller',{type:'equip',id:held.miners[0].id,toolId:ids[0]})).status,400);
 assert.equal((await call('seller',{...a,key:randomUUID()})).status,400);
 assert.equal((await call('buyer-a',{type:'cancel',id:l.id})).status,400);
 assert.equal((await call('seller',{type:'cancel',id:l.id})).status,200);
 const restored=(await call('seller')).state;assert.deepEqual(restored.tools.map(t=>t.id).sort(),before.tools.map(t=>t.id).sort());
 assert.equal((await call('seller',{type:'cancel',id:l.id})).status,400);
});

test('concurrent pickaxe purchases transfer the exact lot and settle Lumita once; Gold is also supported',async()=>{
 await call('toolbuyer-a');await call('toolbuyer-b');
 assert.equal((await call('seller',{type:'list',kind:'tool',tier:0,quantity:2,price:100,currency:'lumita'})).status,200);
 const l=(await call('seller',null,'/api/game?section=market')).listings.find(l=>l.seller===`${prefix}-seller`&&l.kind==='tool');
 const users=['seller','toolbuyer-a','toolbuyer-b'],before=await Promise.all(users.map(u=>call(u)));
 const results=await Promise.all(users.slice(1).map(u=>call(u,{type:'buy',id:l.id})));
 assert.equal(results.filter(r=>r.status===200).length,1);assert.equal(results.filter(r=>r.status===400).length,1);
 const after=await Promise.all(users.map(u=>call(u)));assert.equal(after[0].state.lumita,before[0].state.lumita+95);
 assert.equal(after.reduce((n,r)=>n+r.state.lumita,0),before.reduce((n,r)=>n+r.state.lumita,0)-5);
 const winner=after[results.findIndex(r=>r.status===200)+1].state;
 for(const t of l.item.tools){assert.deepEqual(winner.tools.find(x=>x.id===t.id),t);assert.equal(after.flatMap(r=>r.state.tools).filter(x=>x.id===t.id).length,1);}
 assert.equal((await call('seller',{type:'cancel',id:l.id})).status,400);
 const remaining=after[0].state.tools[0];assert.ok(remaining);
 assert.equal((await call('seller',{type:'list',kind:'tool',tier:0,quantity:1,price:50,currency:'gold'})).status,200);
 const gold=(await call('seller',null,'/api/game?section=market')).listings.find(l=>l.seller===`${prefix}-seller`&&l.kind==='tool');
 const buyer=await call('gold-tool-buyer'),bought=await call('gold-tool-buyer',{type:'buy',id:gold.id});assert.equal(bought.status,200);assert.equal(bought.state.gold,buyer.state.gold-50);assert.deepEqual(bought.state.tools.find(t=>t.id===remaining.id),remaining);
});

test('market rejects invalid currency, quantity and equipped-only picaxe listings without changing state',async()=>{
 const before=(await call('invalid-tools')).state;
 for(const changes of[{currency:'cash'},{quantity:0},{quantity:-1},{quantity:1.5},{quantity:1001},{tier:999},{price:-1}])assert.equal((await call('invalid-tools',{type:'list',kind:'tool',tier:0,quantity:1,price:10,currency:'gold',...changes})).status,400);
 assert.equal((await call('invalid-tools',{type:'list',kind:'tool',tier:0,quantity:1,price:10,currency:'lumita'})).status,400);
 const after=(await call('invalid-tools')).state;assert.deepEqual(after.tools,before.tools);assert.equal(after.gold,before.gold);assert.equal(after.lumita,before.lumita);assert.equal(after.miners[0].toolId,before.miners[0].toolId);
});

test('buying materials and sending a fake discovery cannot reveal or craft a locked recipe',async()=>{
 const s=await call('seller');assert.ok(s.state.ores[1]>=8);
 assert.equal((await call('seller',{type:'list',kind:'ore',ore:1,quantity:8,price:1,currency:'gold'})).status,200);
 const l=(await call('forge-buyer',null,'/api/game?section=market')).listings.find(l=>l.seller===`${prefix}-seller`&&l.kind==='ore');
 const bought=await call('forge-buyer',{type:'buy',id:l.id});assert.equal(bought.status,200);assert.ok(bought.state.ores[1]>=8);assert.equal(!!bought.state.minedOres[1],false);
 const forged=await call('forge-buyer',{type:'craft',tier:0,quantity:1,minedOres:{1:true}});assert.equal(forged.status,400);assert.match(forged.error,/desconhecida/);
 const after=await call('forge-buyer');assert.equal(after.state.tools.length,0);assert.equal(after.state.gold,bought.state.gold);
});

test('locking a material atomically withdraws its Gold and Lumita offers and blocks every sale path',async()=>{
 const before=await call('seller');assert.ok(before.state.ores[1]>=10);
 for(const [quantity,currency]of[[4,'gold'],[3,'lumita']])assert.equal((await call('seller',{type:'list',kind:'ore',ore:1,quantity,price:10,currency})).status,200);
 const offers=(await call('seller',null,'/api/game?section=market')).listings.filter(l=>l.seller===`${prefix}-seller`&&l.kind==='ore');assert.equal(offers.length,2);
 const key=randomUUID(),results=await Promise.all([call('seller',{type:'oreLock',ore:1,locked:true,key}),call('seller',{type:'oreLock',ore:1,locked:true,key})]);assert.ok(results.every(r=>r.status===200));
 const held=await call('seller');assert.equal(held.state.lockedOres[1],true);assert.equal(held.state.ores[1],before.state.ores[1]);assert.equal(held.state.gold,before.state.gold);
 for(const l of offers)assert.equal((await call('buyer-a',{type:'buy',id:l.id})).status,400);
 assert.equal((await call('seller',{type:'sellOre',ore:1,quantity:1})).status,400);
 assert.equal((await call('seller',{type:'list',kind:'ore',ore:1,quantity:1,price:1,currency:'gold'})).status,400);
 assert.equal((await call('seller',{type:'sellAllOres',items:[{id:1,quantity:1}],total:3})).status,400);
 assert.equal((await call('seller',{type:'oreLock',ore:1,locked:false})).status,200);
});

test('a concurrent buyer and material lock cannot duplicate escrowed items',async()=>{
 const before=await call('seller');assert.equal((await call('seller',{type:'list',kind:'ore',ore:1,quantity:1,price:1,currency:'gold'})).status,200);
 const l=(await call('seller',null,'/api/game?section=market')).listings.find(l=>l.seller===`${prefix}-seller`&&l.kind==='ore');const buyer=await call('race-lock-buyer');
 const [lock,buy]=await Promise.all([call('seller',{type:'oreLock',ore:1,locked:true}),call('race-lock-buyer',{type:'buy',id:l.id})]);assert.equal(lock.status,200);assert.ok([200,400].includes(buy.status));
 const after=await call('seller'),received=await call('race-lock-buyer');assert.equal(after.state.ores[1],before.state.ores[1]-(buy.status===200?1:0));assert.equal(received.state.ores[1]||0,(buyer.state.ores[1]||0)+(buy.status===200?1:0));
 assert.ok(!(await call('seller',null,'/api/game?section=market')).listings.some(x=>x.id===l.id));assert.equal((await call('seller',{type:'oreLock',ore:1,locked:false})).status,200);
});

test('confirmed sell-all credits Gold once under simultaneous retries and records one ledger entry',async()=>{
 const before=await call('seller'),items=Object.entries(before.state.ores).filter(([,n])=>n>0).map(([id,quantity])=>({id:Number(id),quantity})),total=items.reduce((sum,t)=>sum+RESOURCES[t.id-1].price*t.quantity,0);assert.ok(items.length);
 const key=randomUUID(),a={type:'sellAllOres',items,total,key},results=await Promise.all([call('seller',a),call('seller',a)]);assert.ok(results.every(r=>r.status===200));
 const after=await call('seller');assert.equal(after.state.gold,before.state.gold+total);for(const item of items)assert.equal(after.state.ores[item.id],0);
 const ledger=(await call('seller',null,'/api/game?section=history')).history.filter(h=>h.kind==='sellAllOres');assert.equal(ledger.length,1);assert.equal(ledger[0].amount,total);
 assert.equal((await call('seller',a)).state.gold,after.state.gold);assert.equal((await call('seller',{...a,key:randomUUID()})).status,400);
});
