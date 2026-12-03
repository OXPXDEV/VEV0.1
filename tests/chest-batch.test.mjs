import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,createMiner,createToolItem} from '../lib/game/engine.mjs';
import {openMinerChest,acknowledgeChest,CHEST_FAMILIES} from '../lib/game/chests.mjs';
import {rewardInventoryTarget} from '../lib/game/chest-presentation.mjs';
const fixture=()=>{const s=createState('batch-test','Teste',1000);for(const f of CHEST_FAMILIES){s.chestLoot[f.chestStock]=10;if(f.keyStock)s.chestLoot[f.keyStock]=10;}return s;};
test('all families support five separately rolled rewards and exact atomic costs',()=>{
 for(const f of CHEST_FAMILIES){const s=fixture(),r=openMinerChest(s,{key:`batch-${f.id}-opening`,family:f.id,quantity:5},createMiner,'trusted',2000,{createToolItem});assert.equal(r.receipts.length,5);assert.equal(new Set(r.receipts.map(r=>r.id)).size,5);assert.equal(s.chestLoot[f.chestStock],5);if(f.keyStock)assert.equal(s.chestLoot[f.keyStock],5);assert.equal(s.chestLoot.opened,5);assert.ok(rewardInventoryTarget(r));if(f.reward==='miner')assert.equal(new Set(r.receipts.map(r=>r.miner.id)).size,5);}
});
test('batch retry, pending recovery and acknowledgement never spend or grant twice',()=>{
 const s=fixture(),a={key:'recover-five-chests',family:'mining',quantity:5};openMinerChest(s,a,createMiner,'seed-a',2000);const before=structuredClone(s);openMinerChest(s,a,createMiner,'seed-b',2500);assert.deepEqual(s,before);
 const recovered=JSON.parse(JSON.stringify(s));assert.equal(recovered.chestLoot.pending.receipts.length,5);acknowledgeChest(recovered,a.key);acknowledgeChest(recovered,a.key);openMinerChest(recovered,a,createMiner,'seed-c',3000);assert.equal(recovered.miners.length,6);assert.equal(recovered.chestLoot.chests,5);
});
test('invalid quantities and missing stock fail without partial rewards or costs',()=>{
 for(const quantity of [0,-1,6,1.5,'5',Infinity]){const s=fixture(),before=structuredClone(s);assert.throws(()=>openMinerChest(s,{key:'invalid-quantity',quantity},createMiner,'seed',2000));assert.deepEqual(s,before);}
 const s=fixture();s.chestLoot.keys=4;const before=structuredClone(s);assert.throws(()=>openMinerChest(s,{key:'missing-five-keys',quantity:5},createMiner,'seed',2000));assert.deepEqual(s,before);
});
