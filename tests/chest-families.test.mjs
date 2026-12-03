import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,createMiner,migrateState,settle} from '../lib/game/engine.mjs';
import {CHEST_FAMILIES,CHEST_ITEMS,chestOdds,chestStock,chestItem,ensureChestLoot,openMinerChest,acknowledgeChest,reserveMarketChest,receiveMarketChest,settleChests,oreChestQuote,availableChestOpenings} from '../lib/game/chests.mjs';
import {inventorySlots} from '../lib/game/inventory.mjs';
import {applyAdminChange} from '../lib/game/admin-actions.mjs';
import {random} from '../lib/game/catalog.mjs';
const fixture=()=>{const s=createState('three-families','Teste',1000);for(const item of CHEST_ITEMS)s.chestLoot[item.stock]=3;return s;};
test('legacy balances, outstanding miner rewards and mining offers survive the family migration',()=>{
 const s=fixture();openMinerChest(s,{key:'legacy-opening'},createMiner,'legacy',2000);const old=structuredClone(s.chestLoot.pending);delete old.family;s.chestLoot.pending=old;
 for(const key of ['oreChests','oreKeys','luritaChests','luritaKeys'])delete s.chestLoot[key];migrateState(s);
 assert.equal(s.chestLoot.chests,2);assert.equal(s.chestLoot.keys,2);assert.deepEqual(s.chestLoot.pending,old);assert.equal(s.chestLoot.oreChests,0);assert.equal(s.chestLoot.luritaKeys,0);
 acknowledgeChest(s,old.id);assert.equal(s.chestLoot.last.miner.id,old.miner.id);assert.equal(chestItem('chest').id,'expedition-chest');assert.equal(chestItem('chestKey').id,'expedition-key');
});
test('each chest consumes precisely its matching pair and another family cannot substitute',()=>{
 for(const f of CHEST_FAMILIES.filter(x=>x.id!=='unique')){const s=fixture(),before=structuredClone(s.chestLoot);const receipt=openMinerChest(s,{key:'pair-opening',family:f.id},createMiner,'pair:'+f.id,2000);assert.equal(receipt.family,f.id);
  for(const item of CHEST_ITEMS)assert.equal(s.chestLoot[item.stock],before[item.stock]-(item.family===f.id?1:0));
  const missing=fixture();missing.chestLoot[f.keyStock]=0;const snapshot=structuredClone(missing);assert.throws(()=>openMinerChest(missing,{key:'wrong-pair',family:f.id},createMiner,'wrong',2000),/precisa de/);assert.deepEqual(missing,snapshot);
 }
 const s=fixture(),before=structuredClone(s);for(const family of ['fake','Lurita',null,{},5])assert.throws(()=>openMinerChest(s,{key:'bad-family',family},createMiner,'bad',2000));assert.deepEqual(s,before);
});
test('Lurita has only Epic, Legendary and Mythic at every rank, with independent looks/passives',()=>{
 for(const rank of [1,10,31,61,100])assert.deepEqual(chestOdds(rank,'lurita').map(x=>x.chance),[0,0,0,.8,.18,.02]);
 const counts=[0,0,0,0,0,0],skins=new Set(),passives=new Set();for(let i=0;i<5000;i++){const s=fixture();s.rank=i%100+1;const won=openMinerChest(s,{key:'lurita-roll',family:'lurita',rarity:0,passive:0},createMiner,'lurita-seed:'+i,2000);counts[won.miner.rarity]++;skins.add(won.miner.skin);passives.add(won.miner.passive);assert.equal(won.miner.level,1);assert.equal(won.miner.active,false);}
 assert.deepEqual(counts.slice(0,3),[0,0,0]);assert.ok(Math.abs(counts[3]/5000-.8)<.025);assert.ok(Math.abs(counts[4]/5000-.18)<.025);assert.ok(Math.abs(counts[5]/5000-.02)<.01);assert.equal(skins.size,90);assert.equal(passives.size,6);
});
test('ore rewards scale with the actual explored mine/level and do not fake first extraction or XP',()=>{
 for(const [mine,level]of [[1,1],[1,10],[8,8],[50,3],[100,10]]){
  const s=fixture();s.mine=mine;s.mineLevel=level;s.rank=100;s.unlockedDepth=1000;const quote=oreChestQuote(s),miners=structuredClone(s.miners);
  const receipt=openMinerChest(s,{key:'ore-pack-opening',family:'ore'},createMiner,`ore:${mine}:${level}`,2000);assert.equal(receipt.miner,undefined);assert.equal(receipt.materials.mine,mine);assert.equal(receipt.materials.level,level);assert.equal(receipt.materials.items.length,2);
  for(const item of receipt.materials.items){const range=quote.items.find(x=>x.id===item.id);assert.ok(item.quantity>=range.min&&item.quantity<=range.max);assert.equal(s.ores[item.id],item.quantity);}
  assert.deepEqual(s.miners,miners);assert.deepEqual(s.minedOres,{});assert.equal(s.totalOres,0);assert.equal(s.chestLoot.oreChests,2);assert.equal(s.chestLoot.chests,3);
  const snapshot=structuredClone(s);assert.deepEqual(openMinerChest(s,{key:'ore-pack-opening',family:'ore'},createMiner,'reroll',3000),receipt);assert.deepEqual(s,snapshot);
  const loaded=migrateState(JSON.parse(JSON.stringify(s)));acknowledgeChest(loaded,receipt.id);assert.deepEqual(loaded.chestLoot.last,receipt);assert.deepEqual(loaded.ores,s.ores);
 }
 assert.ok(oreChestQuote({...fixture(),mine:80,mineLevel:10}).items[0].max>oreChestQuote(fixture()).items[0].max);
});
test('seven item stacks, market escrow and admin adjustments retain exact item identity',()=>{
 const s=fixture();assert.equal(inventorySlots(s,'chests').length,7);assert.equal(availableChestOpenings(s),12);assert.equal(inventorySlots(s,'chests','Lurita').length,2);
 for(const item of CHEST_ITEMS){const seller=fixture(),buyer=createState('buyer','Buyer',1000),lot=reserveMarketChest(seller,item.kind,2,item.id);assert.deepEqual(lot,{id:item.id});assert.equal(chestStock(seller,item.kind,item.id),1);receiveMarketChest(buyer,item.kind,lot,2);assert.equal(chestStock(buyer,item.kind,item.id),2);
  const changed=applyAdminChange(buyer,{type:'stock',kind:item.kind,itemId:item.id,mode:'add',quantity:5});assert.equal(changed.chestLoot[item.stock],7);
 }
 const before=structuredClone(s);for(const lot of [{},null,{id:'fake'},{id:'lurita-key'}])assert.throws(()=>receiveMarketChest(s,'chest',lot,1));assert.throws(()=>reserveMarketChest(s,'chest',1,'lurita-key'));assert.deepEqual(s,before);
});
test('new drops are independent and preserve all legacy rolls across settlement chunks and mine depths',()=>{
 const a=fixture(),b=fixture(),deep=fixture();deep.mine=100;settleChests(a,600000,{});for(let i=0;i<100;i++)settleChests(b,6000,{});settleChests(deep,600000,{});assert.deepEqual(a.chestLoot,b.chestLoot);assert.deepEqual(a.chestLoot,deep.chestLoot);
 let chests=3,keys=3;for(let i=0;i<10000;i++){const r=random(`${a.contractSeed}:chest-drop:${i}`);if(r()<.03)chests++;if(r()<.02)keys++;}assert.equal(a.chestLoot.chests,chests);assert.equal(a.chestLoot.keys,keys);
 for(const item of CHEST_ITEMS.filter(x=>x.family!=='unique'))assert.ok(a.chestLoot[item.stock]>3,`${item.name} drops in any mine`);
 const off=fixture();off.onlineUntil=1000;settle(off,3601000);assert.equal(off.chestLoot.index,15);const idle=fixture();idle.miners[0].active=false;idle.teamSlots.fill(null);settle(idle,3601000);assert.equal(idle.chestLoot.index,0);
});
