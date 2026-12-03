import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,createMiner,migrateState,applyAction,settle} from '../lib/game/engine.mjs';
import {ensureChestLoot,chestOdds,openMinerChest,acknowledgeChest,settleChests,CHEST_CHANCE,CHEST_KEY_CHANCE,reserveMarketChest,receiveMarketChest,chestStock,CHEST_ITEMS,MAX_CHEST_MARKET_LOT} from '../lib/game/chests.mjs';
import {inventorySlots} from '../lib/game/inventory.mjs';

const fixture=()=>{const s=createState('chest-test','Expedição',1000);s.chestLoot.chests=3;s.chestLoot.keys=3;return s;};
test('old saves gain empty chest storage without changing miners or progression',()=>{
 const s=createState('legacy-chest','Legacy',1000),miners=structuredClone(s.miners);delete s.chestLoot;migrateState(s);
 assert.deepEqual(s.chestLoot,{chests:0,keys:0,oreChests:0,oreKeys:0,luritaChests:0,luritaKeys:0,uniqueChests:0,index:0,opened:0,carry:0,pending:null,last:null});assert.deepEqual(s.miners,miners);assert.equal(s.rank,1);
});
test('chest odds sum to one and preserve every existing rarity milestone',()=>{
 for(const rank of [1,10,11,30,31,60,61,90,91,100]){
  const odds=chestOdds(rank);assert.ok(Math.abs(odds.reduce((n,e)=>n+e.chance,0)-1)<1e-12);
  for(const e of odds)assert.equal(e.chance>0,rank>=e.unlocksAt);
 }
 chestOdds(100).forEach((e,i)=>assert.ok(Math.abs(e.chance-[.6,.3,.08,.017,.0027,.0003][i])<1e-12));
});
test('opening consumes one pair and adds a genuine level-one reserve miner with random passive',()=>{
 const s=fixture(),before=s.miners.length;
 applyAction(s,{type:'openChest',key:'opening-0001',rarity:5,skin:89,passive:5,seed:'client-controls-nothing'},2000,{chestSeed:'trusted-seed'});
 const m=s.miners.at(-1);assert.equal(s.chestLoot.chests,2);assert.equal(s.chestLoot.keys,2);assert.equal(s.miners.length,before+1);
 assert.deepEqual(m,{...createMiner('chest-miner:trusted-seed',s.chestLoot.pending.miner.rarity),toolId:null,toolItem:null});assert.ok(m.rarity<2);assert.equal(m.level,1);assert.equal(m.xp,0);assert.equal(m.active,false);assert.equal(m.tool,null);
 assert.deepEqual(s.chestLoot.pending.miner,m);assert.equal(s.chestLoot.pending.at,2000);assert.ok(!s.teamSlots.includes(m.id));
});
test('missing chest or key fails before consumption or a reward',()=>{
 for(const absent of ['chests','keys']){const s=fixture();s.chestLoot[absent]=0;const before=structuredClone(s);assert.throws(()=>openMinerChest(s,{key:'missing-pair'},createMiner,'seed',2000),/precisa de/);assert.deepEqual(s,before);}
});
test('retries, pending rewards and acknowledgement cannot duplicate or reroll the miner',()=>{
 const s=fixture();openMinerChest(s,{key:'duplicate-opening'},createMiner,'first-seed',2000);const before=structuredClone(s);
 openMinerChest(s,{key:'duplicate-opening'},createMiner,'different-seed',2100);assert.deepEqual(s,before);
 assert.throws(()=>openMinerChest(s,{key:'another-opening'},createMiner,'third-seed',2000),/anterior/);assert.deepEqual(s,before);
 assert.throws(()=>acknowledgeChest(s,'other-player-opening'),/não está pendente/);assert.deepEqual(s,before);
 acknowledgeChest(s,'duplicate-opening');acknowledgeChest(s,'duplicate-opening');openMinerChest(s,{key:'duplicate-opening'},createMiner,'fourth-seed',2000);
 assert.equal(s.miners.length,before.miners.length);assert.equal(s.chestLoot.chests,2);assert.equal(s.chestLoot.pending,null);
 openMinerChest(s,{key:'next-good-opening'},createMiner,'next-seed',3000);assert.equal(s.chestLoot.chests,1);assert.equal(s.miners.length,before.miners.length+1);
});
test('a closed tab can recover the exact pending reward from its persisted save',()=>{
 const s=fixture();openMinerChest(s,{key:'recover-opening'},createMiner,'recovery-seed',2000);
 const loaded=migrateState(JSON.parse(JSON.stringify(s)));assert.deepEqual(loaded.chestLoot.pending,s.chestLoot.pending);assert.deepEqual(loaded.miners,s.miners);
 acknowledgeChest(loaded,'recover-opening');assert.equal(loaded.miners.length,s.miners.length);assert.deepEqual(loaded.chestLoot.last,s.chestLoot.pending);
});
test('all appearances and all six passives can be obtained independently',()=>{
 const skins=new Set(),passives=new Set();for(let i=0;i<3000;i++){const s=fixture();s.rank=100;const receipt=openMinerChest(s,{key:'random-opening'},createMiner,`trusted:${i}`,2000);skins.add(receipt.miner.skin);passives.add(receipt.miner.passive);}
 assert.equal(skins.size,90);assert.equal(passives.size,6);
});
test('mine loot is independent, deterministic across settlement chunks and available in every mine',()=>{
 const once=fixture(),chunks=fixture(),deep=fixture();deep.mine=100;const a={},b={},c={};
 settleChests(once,60000,a);for(let i=0;i<1000;i++)settleChests(chunks,60,b);settleChests(deep,60000,c);
 assert.deepEqual(once.chestLoot,chunks.chestLoot);assert.deepEqual(once.chestLoot,deep.chestLoot);assert.ok(once.chestLoot.chests>3&&once.chestLoot.keys>3);
 assert.equal(once.chestLoot.index,1000);assert.ok(Math.abs((once.chestLoot.chests-3)/1000-CHEST_CHANCE)<.02);assert.ok(Math.abs((once.chestLoot.keys-3)/1000-CHEST_KEY_CHANCE)<.02);
});
test('online, offline, inactive workers and simulation mode use the correct attempt cadence',()=>{
 const online=fixture(),offline=fixture(),idle=fixture(),simulation=fixture();for(const s of [online,offline,idle,simulation])s.autoAdvance=false;
 online.onlineUntil=3601000;offline.onlineUntil=1000;simulation.onlineUntil=3601000;idle.miners[0].active=false;idle.teamSlots.fill(null);idle.onlineUntil=3601000;
 settle(online,3601000);settle(offline,3601000);settle(idle,3601000);settle(simulation,3601000,{rareDrops:false});
 assert.equal(online.chestLoot.index,60);assert.equal(offline.chestLoot.index,15);assert.equal(idle.chestLoot.index,0);assert.equal(simulation.chestLoot.index,60);assert.equal(simulation.chestLoot.chests,3);assert.equal(simulation.chestLoot.keys,3);
 const capped=fixture();capped.onlineUntil=1000;settle(capped,1000+3*86400000);assert.equal(capped.chestLoot.index,360);
});
test('chests and keys occupy separate inventory stacks, and the reward is a miner card',()=>{
 const s=fixture();assert.deepEqual(inventorySlots(s,'chests').map(slot=>[slot.kind,slot.quantity]),[['chest',3],['chestKey',3]]);assert.equal(inventorySlots(s,'chests','chave').length,1);
 openMinerChest(s,{key:'inventory-opening'},createMiner,'inventory-seed',2000);const winner=s.miners.at(-1);assert.equal(inventorySlots(s,'miners').filter(slot=>slot.miner.id===winner.id).length,1);
 assert.deepEqual(inventorySlots(s,'chests').map(slot=>slot.quantity),[2,2]);
});
test('chest and key lots reserve free stock and restore it without altering mining counters or rewards',()=>{
 for(const definition of CHEST_ITEMS){const s=fixture();s.chestLoot[definition.stock]=3;const before=structuredClone(s.chestLoot),item=reserveMarketChest(s,definition.kind,2,definition.id);
  assert.deepEqual(item,{id:definition.id});assert.equal(chestStock(s,definition.kind,definition.id),1);receiveMarketChest(s,definition.kind,item,2);assert.deepEqual(s.chestLoot,before);
 }
});
test('listed chest items cannot be consumed, and transferred items work for the buyer',()=>{
 const seller=fixture(),buyer=fixture();buyer.chestLoot.chests=0;buyer.chestLoot.keys=0;
 const chest=reserveMarketChest(seller,'chest',3),key=reserveMarketChest(seller,'chestKey',3),before=structuredClone(seller);
 assert.throws(()=>openMinerChest(seller,{key:'escrow-opening'},createMiner,'escrow',2000),/precisa de/);assert.deepEqual(seller,before);
 receiveMarketChest(buyer,'chest',chest,3);receiveMarketChest(buyer,'chestKey',key,3);openMinerChest(buyer,{key:'buyer-opening'},createMiner,'buyer-entropy',2000);
 assert.equal(buyer.chestLoot.chests,2);assert.equal(buyer.chestLoot.keys,2);assert.equal(buyer.miners.length,2);assert.equal(seller.miners.length,1);
});
test('invalid chest item kinds, IDs and quantities leave all inventory unchanged',()=>{
 const s=fixture();for(const quantity of [0,-1,.5,NaN,Infinity,'2',true,null,MAX_CHEST_MARKET_LOT+1,4]){const before=structuredClone(s);assert.throws(()=>reserveMarketChest(s,'chest',quantity));assert.deepEqual(s,before);}
 for(const [kind,item,quantity]of [['miner',{id:'expedition-chest'},1],['chest',{id:'expedition-key'},1],['chestKey',{id:'forged'},1],['chest',{id:'expedition-chest'},0]]){const before=structuredClone(s);assert.throws(()=>receiveMarketChest(s,kind,item,quantity));assert.deepEqual(s,before);}
});
