import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {CHEST_FAMILIES,CHEST_ITEMS} from '../../lib/game/chests.mjs';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Local Worker fixtures only.');
async function call(user,a,path='/api/game'){const r=await fetch(base+path,{method:a?'POST':'GET',headers:{'oai-authenticated-user-id':`family-api-${user}`,'oai-authenticated-user-email':`${user}@sites.test`,'Content-Type':'application/json',Origin:base},body:a?JSON.stringify({key:randomUUID(),...a}):undefined,signal:AbortSignal.timeout(15000)});return {status:r.status,...await r.json()};}
const offers=async()=>(await call('seller',null,'/api/game?section=market')).listings;
test('all three pairs trade in either currency and bought items open the exact reward family once',async()=>{
 for(const f of CHEST_FAMILIES.filter(x=>x.id!=='unique'))for(const currency of ['gold','lumita']){
  for(const item of CHEST_ITEMS.filter(x=>x.family===f.id)){
   const sellerBefore=(await call('seller')).state;
   assert.equal((await call('seller',{type:'list',kind:item.kind,itemId:item.id,quantity:1,price:41,currency})).status,200);
   const listing=(await offers()).find(x=>x.seller==='family-api-seller'&&x.kind===item.kind&&x.item.id===item.id);assert.ok(listing);assert.equal(listing.currency,currency);
   assert.equal((await call('buyer',{type:'buy',id:listing.id})).status,200);assert.equal((await call('seller')).state.chestLoot[item.stock],sellerBefore.chestLoot[item.stock]-1);
  }
  const before=(await call('buyer')).state,key=randomUUID(),a={type:'openChest',family:f.id,key,rarity:0,seed:'client-controlled'};
  const opened=await call('buyer',a);assert.equal(opened.status,200);const receipt=opened.state.chestLoot.pending;assert.equal(receipt.family,f.id);assert.equal(opened.state.chestLoot[f.chestStock],before.chestLoot[f.chestStock]-1);assert.equal(opened.state.chestLoot[f.keyStock],before.chestLoot[f.keyStock]-1);
  assert.equal((await call('buyer',a)).state.chestLoot.opened,opened.state.chestLoot.opened);
  const reloaded=(await call('buyer')).state;assert.deepEqual(reloaded.chestLoot.pending,receipt);
  if(f.reward==='miner'){assert.equal(opened.state.miners.length,before.miners.length+1);if(f.id==='lurita')assert.ok(receipt.miner.rarity>=3);assert.equal(receipt.miner.active,false);}else{
   assert.equal(opened.state.miners.length,before.miners.length);for(const item of receipt.materials.items)assert.equal(opened.state.ores[item.id],(before.ores[item.id]||0)+item.quantity);assert.deepEqual(opened.state.minedOres,before.minedOres);
  }
  assert.equal((await call('buyer',{type:'acknowledgeChest',id:receipt.id})).status,200);
 }
});
test('wrong keys, fake families and substituted market item IDs do not consume or transfer stock',async()=>{
 const before=(await call('wrong')).state;
 for(const family of ['ore','lurita','fake',null])assert.equal((await call('wrong',{type:'openChest',family})).status,400);
 for(const [kind,itemId]of [['chest','lurita-key'],['chestKey','ore-chest'],['chest','forged']])assert.equal((await call('wrong',{type:'list',kind,itemId,quantity:1,price:1,currency:'gold'})).status,400);
 const after=(await call('wrong')).state;assert.deepEqual(after.chestLoot,before.chestLoot);assert.deepEqual(after.miners,before.miners);assert.deepEqual(after.ores,before.ores);
});
test('simultaneous openings across different families leave exactly one durable pending prize',async()=>{
 const before=(await call('race')).state,results=await Promise.all(CHEST_FAMILIES.filter(x=>x.id!=='unique').map(f=>call('race',{type:'openChest',family:f.id})));
 assert.equal(results.filter(x=>x.status===200).length,1);assert.equal(results.filter(x=>x.status===400).length,2);
 const after=(await call('race')).state,f=CHEST_FAMILIES.find(x=>x.id===after.chestLoot.pending.family);assert.equal(after.chestLoot.opened,1);
 for(const item of CHEST_ITEMS)assert.equal(after.chestLoot[item.stock],before.chestLoot[item.stock]-(item.family===f.id?1:0));
 assert.equal(after.miners.length,before.miners.length+(f.reward==='miner'?1:0));
});
test('a Lurita chest cannot be listed and opened simultaneously; cancellation restores its own variant',async()=>{
 const results=await Promise.all([call('escrow',{type:'list',kind:'chest',itemId:'lurita-chest',quantity:1,price:10,currency:'lumita'}),call('escrow',{type:'openChest',family:'lurita'})]);assert.equal(results.filter(x=>x.status===200).length,1);assert.equal(results.filter(x=>x.status===400).length,1);
 const after=(await call('escrow')).state;assert.equal(after.chestLoot.luritaChests,0);assert.equal(after.chestLoot.chests,1);assert.equal(after.chestLoot.oreChests,1);
 const listing=(await offers()).find(x=>x.seller==='family-api-escrow');if(listing){assert.equal(listing.item.id,'lurita-chest');assert.equal((await call('escrow',{type:'cancel',id:listing.id})).status,200);const restored=(await call('escrow')).state;assert.equal(restored.chestLoot.luritaChests,1);assert.equal(restored.chestLoot.luritaKeys,1);}else{assert.ok(after.chestLoot.pending.miner.rarity>=3);assert.equal(after.chestLoot.luritaKeys,0);}
});
