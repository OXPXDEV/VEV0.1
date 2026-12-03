import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Local Worker fixtures only.');
async function call(user,a){const r=await fetch(base+'/api/game',{method:a?'POST':'GET',headers:{'oai-authenticated-user-id':`depth-api-${user}`,'oai-authenticated-user-email':`${user}@sites.test`,'Content-Type':'application/json',Origin:base},body:a?JSON.stringify({key:randomUUID(),...a}):undefined});return {status:r.status,...await r.json()};}
test('API applies the configured main/next/stone distribution and persists exact selected mine depth',async()=>{
 const initial=await call('player');assert.equal(initial.status,200);assert.equal(initial.state.mineLevel,8);
 const s=initial.state;assert.ok(s.ores[101]>0);assert.ok(s.ores[2]>0);assert.ok(Object.keys(s.ores).every(k=>[1,101,2].includes(Number(k))));assert.ok(Math.abs(s.ores[2]-s.totalOres*.02)<=2);
 const a={type:'mine',mine:2,level:10,key:randomUUID()};const r=await Promise.all([call('player',a),call('player',a)]);assert.ok(r.every(x=>x.status===200));
 const saved=(await call('player')).state;assert.equal(saved.mine,2);assert.equal(saved.mineLevel,10);assert.equal(saved.autoAdvance,false);
 assert.equal((await call('player',{type:'mine',mine:5,level:7})).status,200);
 for(const level of [0,8,11,1.5,'7'])assert.equal((await call('player',{type:'mine',mine:5,level,explorationXP:1e9,rank:100})).status,400);
 const last=(await call('player')).state;assert.equal(last.mine,5);assert.equal(last.mineLevel,7);assert.equal(last.rank,5);
});
test('API migrates legacy saves to internal depth without losing resources, equipment or exploration',async()=>{
 const r=await call('legacy');assert.equal(r.status,200);assert.equal(r.state.schema,7);assert.equal(r.state.mine,5);assert.equal(r.state.mineLevel,7);assert.ok(r.state.ores[1]>=100);assert.equal(r.state.ores[101],73);assert.equal(r.state.gold,10000);assert.equal(r.state.miners[0].tool,1);
 const again=await call('legacy');assert.equal(again.state.mineLevel,7);assert.equal(again.state.miners[0].toolId,r.state.miners[0].toolId);
});
