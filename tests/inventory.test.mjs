import test from 'node:test';
import assert from 'node:assert/strict';
import {inventorySlots,stackLabel} from '../lib/game/inventory.mjs';
import {createState,createMiner,applyAction,ownedTools} from '../lib/game/engine.mjs';
test('ore stacks preserve exact amounts and compact badges do not overstate quantities',()=>{
 const s=createState('bag','Bag',1);s.ores={1:999,2:9600,3:0,4:1234567};
 const slots=inventorySlots(s,'ores');assert.equal(slots.length,3);assert.equal(slots[1].quantity,9600);
 assert.deepEqual([999,9600,999999,1234567].map(stackLabel),['999','9,6k','999,9k','1,2mi']);
});
test('identical free pickaxes stack while equipped items keep their owners and individual identities',()=>{
 const s=createState('stack-tools','Bag',1);s.gold=1000;s.ores[1]=100;s.minedOres[1]=true;
 applyAction(s,{type:'craft',tier:0,quantity:3},2);for(const t of s.tools)t.slots=2;s.miners[0].toolItem.slots=2;const ids=ownedTools(s).map(t=>t.id),saved=JSON.stringify(s);
 let slots=inventorySlots(s,'tools');assert.equal(slots.length,2);assert.equal(slots[0].quantity,3);assert.equal(slots[1].quantity,1);
 assert.equal(slots[1].items[0].equippedBy,s.miners[0].id);assert.equal(JSON.stringify(s),saved);
 assert.deepEqual(slots.flatMap(t=>t.items.map(item=>item.id)).sort(),ids.sort());
 applyAction(s,{type:'equip',id:s.miners[0].id,toolId:slots[0].items[0].id},3);
 slots=inventorySlots(s,'tools');assert.equal(slots[0].quantity,3);assert.equal(slots[1].quantity,1);
 assert.equal(new Set(slots.flatMap(t=>t.items.map(item=>item.id))).size,4);
});
test('miners never collapse into a stack and search accepts accents and partial names',()=>{
 const s=createState('miners-bag','Bag',1),m=createMiner('other-bag');m.name='Íris da Montanha';s.miners.push(m);
 const slots=inventorySlots(s,'miners');assert.equal(slots.length,2);assert.ok(slots.every(t=>t.quantity===1));
 assert.equal(inventorySlots(s,'miners','iris')[0].miner.id,m.id);assert.equal(inventorySlots(s,'miners','ninguém').length,0);
});
