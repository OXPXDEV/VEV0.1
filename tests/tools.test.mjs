import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,createMiner,applyAction,migrateState,ownedTools} from '../lib/game/engine.mjs';

test('crafting three identical pickaxes creates three independent items and charges three recipes',()=>{
 const s=createState('batch-tools','Forge',1);s.gold=1000;s.ores[1]=100;s.minedOres[1]=true;
 applyAction(s,{type:'craft',tier:0,quantity:3},2);
 assert.equal(s.tools.length,3);assert.equal(new Set(s.tools.map(t=>t.id)).size,3);
 assert.equal(s.gold,850);assert.equal(s.ores[1],76);
 applyAction(s,{type:'craft',tier:0,quantity:2},2);
 assert.equal(s.tools.length,5);assert.equal(new Set(s.tools.map(t=>t.id)).size,5);
});

test('legacy tools become individual items without losing equipped tools or duplicating IDs',()=>{
 const s=createState('old-tools','Forge',1);s.schema=2;delete s.miners[0].toolId;
 s.tools=[{id:'old-copy',tier:0},{id:'old-copy',tier:0},{id:'copper',tier:3}];
 const gold=s.gold,xp=s.miners[0].xp;migrateState(s);
 const all=ownedTools(s);assert.equal(all.length,4);assert.equal(new Set(all.map(t=>t.id)).size,4);
 assert.equal(all.filter(t=>t.equippedBy).length,1);assert.equal(s.tools.length,3);assert.equal(s.gold,gold);assert.equal(s.miners[0].xp,xp);
 const saved=JSON.stringify(s);migrateState(s);assert.equal(JSON.stringify(s),saved);
});

test('the exact forged item survives equipping, unequipping, and being given to another miner',()=>{
 const s=createState('tool-identity','Forge',1);s.gold=1000;s.ores[1]=100;s.minedOres[1]=true;
 applyAction(s,{type:'craft',tier:0},2);const item={...s.tools[0]},miner=s.miners[0],other=createMiner('other-tool-holder');s.miners.push(other);
 applyAction(s,{type:'equip',id:miner.id,toolId:item.id},3);assert.equal(miner.toolId,item.id);
 applyAction(s,{type:'equip',id:miner.id,toolId:null},4);assert.ok(s.tools.some(t=>t.id===item.id));
 applyAction(s,{type:'equip',id:other.id,toolId:item.id},5);assert.equal(other.toolId,item.id);assert.equal(other.tool,item.tier);
 assert.throws(()=>applyAction(s,{type:'equip',id:miner.id,toolId:item.id},6),/indisponível/);
});

test('invalid crafting quantities and insufficient resources leave every item and balance unchanged',()=>{
 for(const quantity of [0,-1,1.5,101,'3',null]){
  const s=createState('bad-quantity','Forge',1);s.gold=10000;s.ores[1]=10000;const before=JSON.stringify(s);
  assert.throws(()=>applyAction(s,{type:'craft',tier:0,quantity},2));assert.equal(JSON.stringify(s),before);
 }
 const s=createState('too-poor','Forge',1);s.gold=100;s.ores[1]=100;s.minedOres[1]=true;const before=JSON.stringify(s);
 assert.throws(()=>applyAction(s,{type:'craft',tier:0,quantity:3},2));assert.equal(JSON.stringify(s),before);
});
