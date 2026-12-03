import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,applyAction,migrateState} from '../lib/game/engine.mjs';
import {DEFAULT_UNIQUE_CHEST,UNIQUE_REWARDS} from '../lib/game/unique-chest.mjs';
import {inventorySlots} from '../lib/game/inventory.mjs';
import {rewardInventoryTarget,rewardInventorySlot,regularChestContents} from '../lib/game/chest-presentation.mjs';

test('each exclusive is a selectable inventory item after opening, acknowledging, saving and reloading',()=>{
 for(const reward of UNIQUE_REWARDS.filter(x=>x.exclusive)){
  let s=createState('reward-inventory','Teste',1000);s.chestLoot.uniqueChests=1;
  const config={...structuredClone(DEFAULT_UNIQUE_CHEST),weights:Object.fromEntries(UNIQUE_REWARDS.map(x=>[x.id,x.id===reward.id?100:0]))};
  applyAction(s,{type:'openChest',family:'unique',key:'reward-inventory-open'},2000,{chestSeed:reward.id,uniqueSettings:config});
  const receipt=structuredClone(s.chestLoot.pending),target=rewardInventoryTarget(receipt);
  applyAction(s,{type:'acknowledgeChest',id:receipt.id},2001);s=migrateState(JSON.parse(JSON.stringify(s)));
  const slot=rewardInventorySlot(inventorySlots(s,target.category),target);assert.ok(slot,`${reward.name} must be visible and selectable`);assert.equal(slot.name,reward.name);assert.equal(slot.quantity,1);assert.equal((slot.miner||slot.items[0]).exclusiveId,reward.id);
  assert.equal(s.chestLoot.uniqueChests,0);assert.deepEqual(rewardInventoryTarget(s.chestLoot.last),target);
 }
});
test('chest previews show exact family probabilities and guaranteed material packages',()=>{
 const state=createState('preview','Teste',1000);
 for(const family of ['mining','lurita']){const content=regularChestContents(state,family);assert.equal(content.miners.length,90);assert.ok(Math.abs(content.miners.reduce((n,x)=>n+x.chance,0)-1)<1e-12);assert.ok(Math.abs(content.rarities.reduce((n,x)=>n+x.chance,0)-1)<1e-12);assert.equal(content.passives.length,6);assert.equal(content.miners.at(-1).skin,89);}
 const lurita=regularChestContents(state,'lurita');assert.deepEqual(lurita.rarities.map(x=>x.chance),[0,0,0,.8,.18,.02]);
 const ore=regularChestContents(state,'ore');assert.equal(ore.materials.length,2);assert.ok(ore.materials.every(x=>x.chance===1&&x.max>=x.min));
 assert.equal(rewardInventoryTarget({prize:{kind:'gold',quantity:500}}),null);
});
