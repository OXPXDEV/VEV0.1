import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {UNIQUE_PICKAXES} from '../../lib/game/relics.mjs';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Local Worker fixtures only.');
async function call(user,a,path='/api/game'){
 const r=await fetch(base+path,{method:a?'POST':'GET',headers:{'oai-authenticated-user-id':`relic-api-${user}`,'oai-authenticated-user-email':`${user}@sites.test`,'Content-Type':'application/json',Origin:base},body:a?JSON.stringify({key:randomUUID(),...a}):undefined});return {status:r.status,...await r.json()};
}
let item;
test('unique crafting and enchanting charge exactly once under concurrent retries',async()=>{
 const before=(await call('seller')).state,t=UNIQUE_PICKAXES[0],key=randomUUID(),a={type:'craftUnique',recipeId:t.id,key};
 const crafted=await Promise.all([call('seller',a),call('seller',a)]);assert.ok(crafted.every(r=>r.status===200));
 let after=(await call('seller')).state;assert.equal(after.crystals.brasa,before.crystals.brasa-1);assert.equal(after.tools.length,before.tools.length+1);assert.equal(after.gold,before.gold-t.cost);
 item=after.tools.find(t=>t.slots===3);assert.ok(item);
 const e={type:'enchant',toolId:item.id,slot:2,essence:'origem',key:randomUUID()};const results=await Promise.all([call('seller',e),call('seller',e)]);assert.ok(results.every(r=>r.status===200));
 const s=(await call('seller')).state;assert.equal(s.enchantSerial,1);assert.equal(s.essences.origem,after.essences.origem-1);assert.equal(s.gold,after.gold-300);item=s.tools.find(t=>t.id===item.id);assert.deepEqual(item.enchantments,[{slot:2,essence:'origem'}]);
 const bad=await call('buyer',{type:'enchant',toolId:item.id,slot:0,essence:'origem'});assert.equal(bad.status,400);
});
test('enchanted tools remain immutable in escrow and transfer their exact slots and passives once',async()=>{
 assert.equal((await call('seller',{type:'list',kind:'tool',tier:item.tier,toolId:item.id,quantity:1,price:100,currency:'lumita'})).status,200);
 assert.equal((await call('seller',{type:'enchant',toolId:item.id,slot:0,essence:'potencia'})).status,400);
 const l=(await call('seller',null,'/api/game?section=market')).listings.find(l=>l.seller==='relic-api-seller'&&l.kind==='tool');assert.deepEqual(l.item.tools,[item]);
 const key=randomUUID(),buy={type:'buy',id:l.id,key},before=(await call('buyer')).state.lumita;
 const results=await Promise.all([call('buyer',buy),call('buyer',buy)]);assert.ok(results.every(r=>r.status===200));
 const s=(await call('buyer')).state;assert.equal(s.lumita,before-100);assert.deepEqual(s.tools.filter(t=>t.id===item.id),[item]);
 let r=await call('buyer',{type:'equip',id:s.miners[0].id,toolId:item.id});assert.deepEqual(r.state.miners[0].toolItem,item);
 r=await call('buyer',{type:'equip',id:s.miners[0].id,toolId:null});assert.deepEqual(r.state.tools.find(t=>t.id===item.id),item);
});
test('crystal and essence lots support Gold and Lumita, cancellation, retries and discovery rules',async()=>{
 for(const kind of ['crystal','essence'])for(const currency of ['gold','lumita']){
  const itemId=kind==='crystal'?'geada':'potencia',stock=kind==='crystal'?'crystals':'essences',before=(await call('seller')).state[stock][itemId];
  const a={type:'list',kind,itemId,quantity:2,price:100,currency,key:randomUUID()};assert.equal((await call('seller',a)).status,200);assert.equal((await call('seller',a)).status,200);
  let l=(await call('seller',null,'/api/game?section=market')).listings.find(l=>l.seller==='relic-api-seller'&&l.kind===kind);assert.ok(l);assert.equal((await call('seller')).state[stock][itemId],before-2);
  assert.equal((await call('buyer',{type:'cancel',id:l.id})).status,400);assert.equal((await call('seller',{type:'cancel',id:l.id})).status,200);assert.equal((await call('seller')).state[stock][itemId],before);
  assert.equal((await call('seller',{...a,key:randomUUID()})).status,200);l=(await call('seller',null,'/api/game?section=market')).listings.find(l=>l.seller==='relic-api-seller'&&l.kind===kind);
  const b=(await call('buyer')).state, buy={type:'buy',id:l.id,key:randomUUID()};assert.equal((await call('buyer',buy)).status,200);assert.equal((await call('buyer',buy)).status,200);
  const after=(await call('buyer')).state;assert.equal(after[stock][itemId],(b[stock][itemId]||0)+2);assert.equal(after[currency],b[currency]-100);if(kind==='crystal')assert.equal(after.foundCrystals.geada,undefined);
 }
 assert.equal((await call('seller',{type:'list',kind:'crystal',itemId:'geada',quantity:-1,price:1,currency:'gold'})).status,400);
 assert.equal((await call('buyer',{type:'craftUnique',recipeId:'geada-0'})).status,400);
});
