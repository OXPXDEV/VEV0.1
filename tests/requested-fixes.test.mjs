import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, createMiner, migrateState, applyAction, availableSlots, slotOwned, slotOffer, assignedMiners, GOLD_SLOT_PRICES, LUMITA_SLOT_PRICES } from '../lib/game/engine.mjs';
import {createMineScene,advanceMineScene} from '../lib/game/mine-scene.mjs';

test('all equipped team members appear even when a tool is missing or incompatible',()=>{
 const s=createState('missing-team','Team',1);s.goldSlots=1;s.mine=6;s.rank=6;s.miners[0].tool=19;
 for(let i=1;i<3;i++){const m=createMiner(`missing-${i}`);m.active=true;m.tool=i===1?null:0;s.miners.push(m);s.teamSlots[i]=m.id;}
 const scene=createMineScene(s,0);
 assert.equal(scene.actors.size,3);
 assert.deepEqual([...scene.actors.keys()],s.miners.map(m=>m.id));
});

test('two free, eight gold and ten Lumita slots charge their exact increasing prices',()=>{
 const s=createState('slot-shop','Slots',1);s.gold=1e12;s.lumita=1e12;
 assert.equal(availableSlots(s),2);assert.equal(slotOwned(s,3),false);assert.equal(slotOwned(s,10),false);
 for(const [currency,prices] of [['gold',GOLD_SLOT_PRICES],['lumita',LUMITA_SLOT_PRICES]]){
  for(const price of prices){const offer=slotOffer(s,currency),before=s[currency];assert.equal(offer.price,price);
   applyAction(s,{type:'buySlot',currency,slot:offer.slot},2);assert.equal(s[currency],before-price);assert.equal(slotOwned(s,offer.slot),true);
  }
  assert.equal(slotOffer(s,currency),null);assert.throws(()=>applyAction(s,{type:'buySlot',currency,slot:0},2));
 }
 assert.equal(availableSlots(s),20);
});

test('Lumita and gold slots unlock independently and locked slots reject card assignment',()=>{
 const s=createState('independent','Slots',1),id=s.miners[0].id;s.lumita=10000;
 const before=structuredClone(s);assert.throws(()=>applyAction(s,{type:'buySlot',currency:'gold',slot:2},2),/Saldo/);assert.equal(s.gold,before.gold);
 applyAction(s,{type:'buySlot',currency:'lumita',slot:10},2);assert.equal(s.lumita,7500);assert.equal(availableSlots(s),3);
 assert.throws(()=>applyAction(s,{type:'assign',id,slot:3},2),/comprado/);
 applyAction(s,{type:'assign',id,slot:10},2);assert.equal(s.teamSlots[10],id);assert.equal(s.teamSlots[0],null);assert.equal(assignedMiners(s).length,1);
 assert.throws(()=>applyAction(s,{type:'buySlot',currency:'lumita',slot:10},2),/mudou/);
 assert.throws(()=>applyAction(s,{type:'buySlot',currency:'invalid',slot:11},2));
});

test('card replacement and removal never duplicate workers and basic equipment is granted',()=>{
 const s=createState('cards','Cards',1),m=createMiner('reserve-card');s.miners.push(m);
 const first=s.miners[0];applyAction(s,{type:'assign',slot:0,id:m.id},2);
 assert.equal(m.tool,0);assert.equal(m.active,true);assert.equal(first.active,false);assert.equal(assignedMiners(s).length,1);
 applyAction(s,{type:'assign',slot:1,id:m.id},2);assert.equal(s.teamSlots[0],null);assert.equal(assignedMiners(s).length,1);
 applyAction(s,{type:'assign',slot:1,id:null},2);assert.equal(m.active,false);assert.equal(assignedMiners(s).length,0);
 m.listed=true;assert.throws(()=>applyAction(s,{type:'assign',slot:1,id:m.id},2),/indisponível/);
});

test('legacy migration preserves every equipped miner, XP, currencies and purchased slots on repeated loads',()=>{
 const s=createState('legacy','Legacy',1);s.schema=1;delete s.teamSlots;delete s.goldSlots;delete s.lumitaSlots;
 for(let i=1;i<20;i++){const m=createMiner(`legacy-${i}`);m.active=true;s.miners.push(m);}
 const gold=s.gold,lumita=s.lumita,ids=s.miners.map(m=>m.id);
 migrateState(s);assert.equal(availableSlots(s),20);assert.deepEqual(assignedMiners(s).map(m=>m.id),ids);
 assert.equal(s.gold,gold);assert.equal(s.lumita,lumita);assert.ok(s.miners.every(m=>m.tool===0));
 const saved=JSON.stringify(s);migrateState(s);assert.equal(JSON.stringify(s),saved);
});

test('one visible impact breaks exactly one individual stone',()=>{
 const s=createState('one-hit','One',1),scene=createMineScene(s,0);let hits=0;
 for(let now=25;now<=15000;now+=25){
  const before=scene.removed.size;
  const impacts=advanceMineScene(scene,s,now);
  for(const event of impacts){hits++;assert.equal(event.broken,true);assert.equal(event.damage,1);assert.ok(scene.removed.has(event.rock));}
  assert.equal(scene.removed.size-before,impacts.length);
 }
 assert.ok(hits>0);
});
