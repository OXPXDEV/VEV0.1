import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {BALANCE_VERSION,DEPTH_COSTS} from '../../lib/game/balance.mjs';import {RESOURCES} from '../../lib/game/catalog.mjs';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Local Worker fixtures only.');
async function call(user,a,path='/api/game'){const r=await fetch(base+path,{method:a?'POST':'GET',headers:{'oai-authenticated-user-id':'resource-api-'+user,'oai-authenticated-user-email':user+'@sites.test','Content-Type':'application/json',Origin:base},body:a?JSON.stringify({key:randomUUID(),...a}):undefined});return {status:r.status,...await r.json()};}
test('manual resource unlock is charged once under simultaneous retries and preserves stored state',async()=>{
 const before=(await call('manual')).state,a={type:'unlockDepth',depth:1,balanceVersion:BALANCE_VERSION,key:randomUUID()};
 const results=await Promise.all([call('manual',a),call('manual',a)]);assert.ok(results.every(r=>r.status===200));
 const after=(await call('manual')).state;assert.equal(after.unlockedDepth,2);assert.equal(after.mineLevel,2);assert.equal(after.gold,before.gold);assert.equal(after.progressionLog.filter(e=>e.depth===1).length,1);
 for(const r of DEPTH_COSTS[0].requirements)assert.ok(after.ores[r.id]>=before.ores[r.id]-r.quantity&&after.ores[r.id]<=before.ores[r.id]-r.quantity+5);
 const history=await call('manual',null,'/api/game?section=history');assert.equal(history.history.filter(e=>e.kind==='unlockDepth').length,1);
});
test('different operation keys cannot buy the same depth twice, and stale or fabricated quotes are rejected',async()=>{
 const a={type:'unlockDepth',depth:1,balanceVersion:BALANCE_VERSION},results=await Promise.all([call('concurrent',a),call('concurrent',a)]);assert.deepEqual(results.map(r=>r.status).sort(),[200,400]);
 assert.equal((await call('concurrent',{...a,depth:2,balanceVersion:'stale'})).status,400);assert.equal((await call('concurrent',{...a,depth:9,requirements:[],quantity:0,rank:100})).status,400);assert.equal((await call('concurrent')).state.unlockedDepth,2);
});
test('selling confirmed stocks concurrently with an unlock never partially charges or duplicates resources',async()=>{
 const before=(await call('race')).state,items=Object.entries(before.ores).map(([id,quantity])=>({id:Number(id),quantity})),total=items.reduce((n,r)=>n+RESOURCES[r.id-1].price*r.quantity,0);
 const results=await Promise.all([call('race',{type:'unlockDepth',depth:1,balanceVersion:BALANCE_VERSION}),call('race',{type:'sellAllOres',items,total})]);assert.deepEqual(results.map(r=>r.status).sort(),[200,400]);
 const s=(await call('race')).state;assert.ok(Object.values(s.ores).every(n=>n>=0));assert.ok(s.unlockedDepth===1||s.unlockedDepth===2);assert.equal(s.gold,before.gold+(s.unlockedDepth===1?total:0));
});
test('automatic resource spending defaults off and only chains payments after explicit activation',async()=>{
 let s=(await call('automatic')).state;assert.equal(s.autoUnlock,false);assert.equal(s.unlockedDepth,1);s=(await call('automatic',{type:'settings',autoUnlock:true})).state;assert.equal(s.autoUnlock,true);
 s=(await call('automatic')).state;assert.equal(s.unlockedDepth,4);assert.equal(s.progressionLog.length,3);assert.equal(s.autoAdvance,true);
 await call('automatic',{type:'settings',autoUnlock:false});assert.equal((await call('automatic')).state.autoUnlock,false);
});
test('legacy resource progress migration preserves unlocked depths without charging or enabling automatic purchases',async()=>{
 const s=(await call('legacy')).state;assert.equal(s.schema,7);assert.equal(s.unlockedDepth,66);assert.equal(s.mine,1);assert.equal(s.mineLevel,8);assert.equal(s.autoUnlock,false);assert.ok(s.ores[1]>=123&&s.ores[101]>=99);assert.equal(s.gold,5000);assert.equal(s.progressionLog.length,0);
});
