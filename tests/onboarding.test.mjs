import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayerState,createState,applyAction,settle,migrateState,availableSlots,slotOffer,slotOwned,GOLD_SLOT_PRICES,LUMITA_SLOT_PRICES} from '../lib/game/engine.mjs';
import {reserveMarketChest} from '../lib/game/chests.mjs';
import {setPassSeason} from '../lib/game/pass-activity.mjs';
const at=1800000000000;
const start=()=>{const s=createPlayerState('new-player','Novato',at);applyAction(s,{type:'tutorialStart'},at);return s;};
const open=s=>applyAction(s,{type:'openChest',family:'mining',quantity:1,key:'first-chest-001'},at,{chestSeed:'server-secret'});

test('real new accounts have no hidden starter and receive exactly one chest/key once',()=>{
 const s=createPlayerState('new-player','Novato',at);assert.equal(s.miners.length,0);assert.equal(s.teamSlots.filter(Boolean).length,0);assert.equal(availableSlots(s),2);assert.equal(s.chestLoot.chests,0);
 settle(s,at+3600000);assert.equal(s.totalOres,0);assert.equal(s.miners.length,0);
 for(let n=0;n<5;n++)applyAction(s,{type:'tutorialStart'},at+n);assert.equal(s.chestLoot.chests,1);assert.equal(s.chestLoot.keys,1);assert.equal(s.tutorial.step,'open');
 const saved=migrateState(JSON.parse(JSON.stringify(s)));applyAction(saved,{type:'tutorialStart'},at+99);assert.equal(saved.chestLoot.chests,1);assert.equal(saved.chestLoot.keys,1);
});
test('tutorial chest delivers one random passive miner, consumes both items, and survives retries/reloads',()=>{
 let s=start();setPassSeason(s,{id:'test',startsAt:at-1,endsAt:at+86400000});open(s);assert.equal(s.miners.length,1);assert.equal(s.chestLoot.chests,0);assert.equal(s.chestLoot.keys,0);assert.equal(s.tutorial.step,'equip');
 const m=s.miners[0];assert.equal(m.id,s.tutorial.minerId);assert.equal(m.active,false);assert.equal(m.tool,null);assert.ok(m.passive>=0&&m.passive<6);assert.equal(m.level,1);assert.equal(s.passActivity.total.hired,1);
 const item=JSON.stringify(m);open(s);assert.equal(s.miners.length,1);assert.equal(JSON.stringify(s.miners[0]),item);
 s=migrateState(JSON.parse(JSON.stringify(s)));applyAction(s,{type:'acknowledgeChest',id:'first-chest-001'},at);open(s);assert.equal(s.miners.length,1);assert.equal(s.chestLoot.opened,1);
 applyAction(s,{type:'tutorialStart'},at);assert.equal(s.chestLoot.keys,0);
});
test('tutorial cannot skip the first reward or sell the last kit items and become stranded',()=>{
 const s=start(),before=structuredClone(s);
 for(const action of [{type:'openChest',family:'ore',key:'other-chest-001'},{type:'openChest',family:'mining',quantity:2,key:'other-chest-002'},{type:'tutorialNext',step:'open'}])assert.throws(()=>applyAction(s,action,at));
 for(const kind of ['chest','chestKey'])assert.throws(()=>reserveMarketChest(s,kind,1),/tutorial/);assert.deepEqual(s,before);
});
test('tutorial progresses through real equipment and server-verified mining, then finishes without more rewards',()=>{
 const s=start();open(s);applyAction(s,{type:'acknowledgeChest',id:s.chestLoot.pending.id},at);const m=s.miners[0];
 applyAction(s,{type:'assign',slot:0,id:m.id},at);assert.equal(s.tutorial.step,'mine');assert.equal(m.active,true);assert.equal(m.tool,0);assert.ok(m.toolId);
 assert.throws(()=>applyAction(s,{type:'tutorialNext',step:'mine'},at),/primeira pedra/);
 s.lastAt=at;s.onlineUntil=at+60000;settle(s,at+60000,{rareDrops:false});assert.ok(m.minedBlocks>0);assert.ok(s.totalOres>0);
 for(const step of ['mine','inventory','forge','explore']){assert.equal(s.tutorial.step,step);applyAction(s,{type:'tutorialNext',step},at+60000);}
 assert.equal(s.tutorial.step,'done');assert.equal(s.tutorial.completedAt,at+60000);assert.equal(s.miners.length,1);assert.equal(s.chestLoot.chests,0);assert.equal(s.chestLoot.keys,0);
});
test('existing saves retain every owned slot, miner, tool and balance with idempotent conversion',()=>{
 for(const count of [0,1,7]){
  const s=createState('existing','Veterano',at);delete s.teamSlotVersion;delete s.tutorial;s.goldSlots=count;s.lumitaSlots=2;
  const before=structuredClone(s),owned=Array.from({length:20},(_,i)=>slotOwned(s,i));migrateState(s);
  assert.equal(s.goldSlots,count+1);assert.equal(availableSlots(s),3+count+2);for(let i=0;i<20;i++)assert.equal(slotOwned(s,i),owned[i]);
  assert.deepEqual(s.miners,before.miners);assert.deepEqual(s.teamSlots,before.teamSlots);assert.equal(s.gold,before.gold);assert.equal(s.lumita,before.lumita);assert.equal(s.tutorial.step,'done');
  const saved=JSON.stringify(s);migrateState(s);assert.equal(JSON.stringify(s),saved);applyAction(s,{type:'tutorialStart'},at);assert.equal(s.chestLoot.chests,0);
 }
});
test('third slot and premium slots have expensive authoritative prices, preserving maximum twenty',()=>{
 const s=start();assert.equal(slotOffer(s,'gold').slot,2);assert.equal(slotOffer(s,'gold').price,25000);assert.equal(slotOffer(s,'lumita').price,2500);
 const before=structuredClone(s);assert.throws(()=>applyAction(s,{type:'buySlot',currency:'gold',slot:2,price:1},at),/Saldo/);assert.deepEqual(s,before);
 s.gold=1e12;s.lumita=1e12;
 for(const currency of ['gold','lumita']){const prices=currency==='gold'?GOLD_SLOT_PRICES:LUMITA_SLOT_PRICES;for(const price of prices){const offer=slotOffer(s,currency),old=s[currency];applyAction(s,{type:'buySlot',currency,slot:offer.slot,price:0},at);assert.equal(s[currency],old-price);}assert.equal(slotOffer(s,currency),null);}
 assert.equal(availableSlots(s),20);assert.equal(s.goldSlots,8);assert.equal(s.lumitaSlots,10);
});
