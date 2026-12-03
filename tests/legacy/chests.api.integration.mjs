import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Local Worker fixtures only.');
async function call(user,a){const r=await fetch(base+'/api/game',{method:a?'POST':'GET',headers:{'oai-authenticated-user-id':`chest-api-${user}`,'oai-authenticated-user-email':`${user}@sites.test`,'Content-Type':'application/json',Origin:base},body:a?JSON.stringify({key:randomUUID(),...a}):undefined});return {status:r.status,...await r.json()};}
test('concurrent retries consume one pair, preserve one reward and survive reconnecting',async()=>{
 const before=(await call('owner')).state,key=randomUUID(),payload={type:'openChest',key,seed:'forged',rarity:5,skin:89,passive:5};
 const results=await Promise.all([call('owner',payload),call('owner',payload)]);assert.ok(results.every(r=>r.status===200));
 let after=(await call('owner')).state;assert.equal(after.chestLoot.chests,before.chestLoot.chests-1);assert.equal(after.chestLoot.keys,before.chestLoot.keys-1);assert.equal(after.miners.length,before.miners.length+1);
 const receipt=after.chestLoot.pending;assert.equal(receipt.id,key);assert.ok(receipt.miner.rarity<2);assert.notEqual(receipt.miner.seed,'chest-miner:forged');assert.deepEqual(after.miners.at(-1),receipt.miner);assert.equal(after.gold,before.gold);assert.equal(after.lumita,before.lumita);
 assert.equal((await call('other',{type:'acknowledgeChest',id:key})).status,400);assert.equal((await call('owner',{type:'openChest'})).status,400);
 const ack={type:'acknowledgeChest',id:key,key:randomUUID()};assert.ok((await Promise.all([call('owner',ack),call('owner',ack)])).every(r=>r.status===200));
 assert.equal((await call('owner',payload)).status,200);after=(await call('owner')).state;assert.equal(after.chestLoot.pending,null);assert.equal(after.miners.length,before.miners.length+1);assert.deepEqual(after.chestLoot.last,receipt);
});
test('different simultaneous opening IDs cannot spend a second pair while a prize is pending',async()=>{
 const before=(await call('race')).state,results=await Promise.all([call('race',{type:'openChest'}),call('race',{type:'openChest'})]);
 assert.equal(results.filter(r=>r.status===200).length,1);assert.equal(results.filter(r=>r.status===400).length,1);
 const after=(await call('race')).state;assert.equal(after.chestLoot.chests,before.chestLoot.chests-1);assert.equal(after.chestLoot.keys,before.chestLoot.keys-1);assert.equal(after.miners.length,before.miners.length+1);assert.equal(after.chestLoot.opened,1);
});
test('pairs eventually run out and no fourth reward can be minted',async()=>{
 for(let i=0;i<3;i++){let r=await call('other',{type:'openChest'});assert.equal(r.status,200);assert.equal((await call('other',{type:'acknowledgeChest',id:r.state.chestLoot.pending.id})).status,200);}
 const before=(await call('other')).state;assert.equal(before.chestLoot.chests,0);assert.equal(before.chestLoot.keys,0);assert.equal((await call('other',{type:'openChest'})).status,400);const after=(await call('other')).state;assert.equal(after.miners.length,before.miners.length);assert.equal(after.chestLoot.opened,3);
});
