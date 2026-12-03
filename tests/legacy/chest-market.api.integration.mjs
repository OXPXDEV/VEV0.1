import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Local Worker fixtures only.');
async function call(user,a,path='/api/game'){const r=await fetch(base+path,{method:a?'POST':'GET',headers:{'oai-authenticated-user-id':`chest-market-${user}`,'oai-authenticated-user-email':`${user}@sites.test`,'Content-Type':'application/json',Origin:base},body:a?JSON.stringify({key:randomUUID(),...a}):undefined});return {status:r.status,...await r.json()};}
const offers=async user=>(await call(user,null,'/api/game?section=market')).listings;
test('chests and keys list, cancel and trade whole stacks in Gold and Lumita exactly once',async()=>{
 for(const [kind,stock]of [['chest','chests'],['chestKey','keys']])for(const currency of ['gold','lumita']){
  const before=(await call('seller')).state,a={type:'list',kind,quantity:2,price:101,currency,key:randomUUID()};
  assert.ok((await Promise.all([call('seller',a),call('seller',a)])).every(r=>r.status===200));
  let listing=(await offers('seller')).find(l=>l.seller==='chest-market-seller'&&l.kind===kind);assert.ok(listing);assert.equal(listing.quantity,2);assert.deepEqual(listing.item,{id:kind==='chest'?'expedition-chest':'expedition-key'});assert.equal((await call('seller')).state.chestLoot[stock],before.chestLoot[stock]-2);
  assert.equal((await call('buyer-a',{type:'cancel',id:listing.id})).status,400);assert.equal((await call('seller',{type:'buy',id:listing.id})).status,400);
  const cancel={type:'cancel',id:listing.id,key:randomUUID()};assert.ok((await Promise.all([call('seller',cancel),call('seller',cancel)])).every(r=>r.status===200));assert.equal((await call('seller')).state.chestLoot[stock],before.chestLoot[stock]);
  assert.equal((await call('seller',{...a,key:randomUUID()})).status,200);listing=(await offers('seller')).find(l=>l.seller==='chest-market-seller'&&l.kind===kind);
  const buyer=(await call('buyer-a')).state,buy={type:'buy',id:listing.id,key:randomUUID()};assert.ok((await Promise.all([call('buyer-a',buy),call('buyer-a',buy)])).every(r=>r.status===200));
  const after=(await call('buyer-a')).state,seller=(await call('seller')).state;assert.equal(after.chestLoot[stock],buyer.chestLoot[stock]+2);assert.equal(after[currency],buyer[currency]-101);assert.equal(seller[currency],before[currency]+95);assert.equal(seller.chestLoot[stock],before.chestLoot[stock]-2);
  assert.ok(!(await offers('seller')).some(l=>l.id===listing.id));
 }
});
test('simultaneous buyers cannot duplicate a chest lot or its payment',async()=>{
 assert.equal((await call('seller',{type:'list',kind:'chest',quantity:3,price:20,currency:'gold'})).status,200);const l=(await offers('seller')).find(l=>l.seller==='chest-market-seller'&&l.kind==='chest');
 const users=['seller','buyer-a','buyer-b'],before=await Promise.all(users.map(async u=>(await call(u)).state));
 const results=await Promise.all(['buyer-a','buyer-b'].map(u=>call(u,{type:'buy',id:l.id})));assert.equal(results.filter(r=>r.status===200).length,1);assert.equal(results.filter(r=>r.status===400).length,1);
 const after=await Promise.all(users.map(async u=>(await call(u)).state));assert.equal(after.reduce((n,s)=>n+s.chestLoot.chests,0),before.reduce((n,s)=>n+s.chestLoot.chests,0)+3);assert.equal(after.reduce((n,s)=>n+s.gold,0),before.reduce((n,s)=>n+s.gold,0)-1);
});
test('a single chest cannot be listed and opened at the same time',async()=>{
 const before=(await call('race')).state,results=await Promise.all([call('race',{type:'list',kind:'chest',quantity:1,price:10,currency:'gold'}),call('race',{type:'openChest'})]);
 assert.equal(results.filter(r=>r.status===200).length,1);assert.equal(results.filter(r=>r.status===400).length,1);const after=(await call('race')).state;assert.equal(after.chestLoot.chests,0);
 const listed=(await offers('race')).find(l=>l.seller==='chest-market-race');if(listed){assert.equal(after.chestLoot.keys,1);assert.equal(after.miners.length,before.miners.length);assert.equal((await call('race',{type:'cancel',id:listed.id})).status,200);assert.equal((await call('race',{type:'openChest'})).status,200);}else{assert.equal(after.chestLoot.keys,0);assert.equal(after.miners.length,before.miners.length+1);assert.ok(after.chestLoot.pending);}
});
test('forged or unavailable quantities cannot create chest or key listings',async()=>{
 const before=(await call('seller')).state;for(const kind of ['chest','chestKey'])for(const quantity of [0,-1,.5,'2',true,null,1_000_001,1000])assert.equal((await call('seller',{type:'list',kind,quantity,price:1,currency:'gold'})).status,400);
 const after=(await call('seller')).state;assert.deepEqual(after.chestLoot,before.chestLoot);assert.equal(after.gold,before.gold);assert.equal(after.lumita,before.lumita);
});
