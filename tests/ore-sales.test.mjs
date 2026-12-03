import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,applyAction,addOre,migrateState} from '../lib/game/engine.mjs';
import {oreSaleQuote} from '../lib/game/ore-sales.mjs';
import {inventorySlots} from '../lib/game/inventory.mjs';
import {RESOURCES,GOLD_LIMIT} from '../lib/game/catalog.mjs';

const fixture=()=>{const s=createState('bulk-sale','Bag',1);addOre(s,1,10);addOre(s,3,5);addOre(s,101,2);return s;};
const saleAction=quote=>({type:'sellAllOres',items:quote.items.map(({id,quantity})=>({id,quantity})),total:quote.total});

test('sell-all quote covers the whole inventory despite a filtered view and skips protected materials',()=>{
 const s=fixture();applyAction(s,{type:'oreLock',ore:3,locked:true},2);
 assert.equal(inventorySlots(s,'ores','bauxita').length,1);
 const q=oreSaleQuote(s);assert.deepEqual(q.items.map(t=>t.id),[1,101]);assert.equal(q.quantity,12);assert.equal(q.locked,1);assert.equal(q.total,12*3);
 const gold=s.gold,miners=structuredClone(s.miners),tools=structuredClone(s.tools),history={...s.minedOres};applyAction(s,saleAction(q),2);
 assert.equal(s.gold,gold+q.total);assert.equal(s.ores[1],0);assert.equal(s.ores[101],0);assert.equal(s.ores[3],5);
 assert.deepEqual(s.miners,miners);assert.deepEqual(s.tools,tools);assert.deepEqual(s.minedOres,history);
});

test('material protection persists, covers newly mined units and blocks individual selling until unlocked',()=>{
 const s=fixture();applyAction(s,{type:'oreLock',ore:1,locked:true},2);addOre(s,1,7);
 const saved=JSON.parse(JSON.stringify(s));migrateState(saved);assert.equal(inventorySlots(saved,'ores').find(t=>t.ore.id===1).locked,true);
 assert.throws(()=>applyAction(saved,{type:'sellOre',ore:1,quantity:1},2),/travado/);assert.equal(saved.ores[1],17);
 applyAction(saved,{type:'oreLock',ore:1,locked:false},2);applyAction(saved,{type:'sellOre',ore:1,quantity:17},2);assert.equal(saved.ores[1],0);
});

test('only confirmed quantities sell, so newly mined materials remain in the bag',()=>{
 const s=fixture(),q=oreSaleQuote(s);addOre(s,1,9);addOre(s,5,4);
 applyAction(s,saleAction(q),2);assert.equal(s.ores[1],9);assert.equal(s.ores[5],4);assert.equal(s.ores[3],0);
});

test('a newly locked or missing material aborts the entire confirmed sale without partial changes',()=>{
 for(const change of[s=>applyAction(s,{type:'oreLock',ore:3,locked:true},2),s=>s.ores[3]=0]){
  const s=fixture(),q=oreSaleQuote(s);change(s);const before=JSON.stringify(s);
  assert.throws(()=>applyAction(s,saleAction(q),2));assert.equal(JSON.stringify(s),before);
 }
});

test('invalid quantities, duplicate IDs and forged totals never alter balances or items',()=>{
 for(const patch of[{items:[]},{items:[{id:1,quantity:-1}]},{items:[{id:1,quantity:1.5}]},{items:[{id:1,quantity:1},{id:1,quantity:1}]},{items:[{id:999,quantity:1}]},{total:1}]){
  const s=fixture(),a={...saleAction(oreSaleQuote(s)),...patch},before=JSON.stringify(s);assert.throws(()=>applyAction(s,a,2));assert.equal(JSON.stringify(s),before);
 }
});

test('all-locked and empty inventories cannot be sold; protection does not prevent forging',()=>{
 const s=fixture();for(const id of[1,3,101])applyAction(s,{type:'oreLock',ore:id,locked:true},2);
 assert.equal(oreSaleQuote(s).items.length,0);assert.ok(oreSaleQuote(s).error);assert.ok(oreSaleQuote(createState('empty','Bag',1)).error);
 applyAction(s,{type:'craft',tier:0,quantity:1},2);assert.equal(s.ores[1],2);assert.equal(s.lockedOres[1],true);
});

test('sales cannot consume items if the credited Gold would exceed the safe balance limit',()=>{
 const s=fixture();s.gold=GOLD_LIMIT;const q=oreSaleQuote(s),before=JSON.stringify(s);assert.ok(q.error);assert.throws(()=>applyAction(s,saleAction(q),2));assert.equal(JSON.stringify(s),before);
 const old=fixture();delete old.lockedOres;migrateState(old);assert.deepEqual(old.lockedOres,{});assert.equal(old.ores[101],2);
 assert.equal(RESOURCES[100].ore,'Bauxita');
});
