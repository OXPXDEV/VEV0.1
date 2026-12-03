import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mineDimensions} from '../../lib/game/mine-expansion.mjs';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Local Worker only.');
const prefix=`expansion-${randomUUID()}`,id=user=>user==='owner'?'admin-api-owner':`${prefix}-${user}`;
async function call(user,a,path='/api/game'){const r=await fetch(base+path,{method:a?'POST':'GET',headers:{...(user?{'oai-authenticated-user-id':id(user),'oai-authenticated-user-email':`${user}@sites.test`}:{}),Origin:base,'Content-Type':'application/json'},body:a?JSON.stringify({key:randomUUID(),...a}):undefined});return {status:r.status,...await r.json()};}
async function configure(percent,price,active=true){const read=await call('owner',null,'/api/admin?view=shop');assert.equal(read.status,200,read.error);const r=await call('owner',{type:'mineExpansionConfig',expectedVersion:read.shop.expansionSettings.version,config:{percent,price,active},reason:'Validar expansão permanente'},'/api/admin');assert.equal(r.status,200,r.error);return r.shop.expansionSettings;}
test('admin config, price guards, retries, concurrent purchases and four-expansion limit preserve paid sizes',async()=>{
 assert.equal((await call('buyer',{type:'mineExpansionConfig',reason:'Configuração indevida',config:{percent:100,price:1,active:true}},'/api/admin')).status,403);
 const config=await configure(25,40),before=await call('buyer'),a={type:'mineExpand',version:config.version,price:40,level:0,key:randomUUID()};
 assert.equal((await call('buyer',{...a,key:randomUUID(),price:1})).status,400);
 const repeat=await Promise.all([call('buyer',a),call('buyer',a)]);assert.ok(repeat.every(r=>r.status===200),JSON.stringify(repeat));
 let s=(await call('buyer')).state;assert.equal(s.lumita,before.state.lumita-40);assert.equal(s.mineExpansion.purchases.length,1);assert.equal(mineDimensions(s).width,50);
 const updated=await configure(50,80);assert.equal(mineDimensions((await call('buyer')).state).width,50);
 assert.equal((await call('buyer',{...a,key:randomUUID(),level:1})).status,400);
 const concurrent=await Promise.all([call('buyer',{type:'mineExpand',level:1,price:80,version:updated.version}),call('buyer',{type:'mineExpand',level:1,price:80,version:updated.version})]);assert.equal(concurrent.filter(r=>r.status===200).length,1);
 for(const level of [2,3])assert.equal((await call('buyer',{type:'mineExpand',level,price:80,version:updated.version})).status,200);
 s=(await call('buyer')).state;assert.equal(s.lumita,720);assert.equal(mineDimensions(s).width,110);assert.equal(s.mineExpansion.purchases.length,4);
 assert.equal((await call('buyer',{type:'mineExpand',level:4,price:80,version:updated.version})).status,400);
 await call('buyer',a);assert.equal((await call('buyer')).state.lumita,720);
 const history=await call('buyer',null,'/api/game?section=shop');assert.equal(history.orders.filter(o=>o.kind==='expansion').length,4);
 const paused=await configure(25,10,false);assert.equal((await call('other',{type:'mineExpand',level:0,price:10,version:paused.version})).status,400);
 await configure(25,1000,true);
});
