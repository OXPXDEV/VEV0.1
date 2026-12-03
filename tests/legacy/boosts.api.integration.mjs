import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Local Worker only.');
const prefix=`boost-${randomUUID()}`;
const id=user=>user==='owner'?'admin-api-owner':`${prefix}-${user}`;
async function call(user,a,path='/api/game',origin=base){const r=await fetch(base+path,{method:a?'POST':'GET',headers:{...(user?{'oai-authenticated-user-id':id(user),'oai-authenticated-user-email':`${user}@sites.test`}:{}),Origin:origin,'Content-Type':'application/json'},body:a?JSON.stringify({key:randomUUID(),...a}):undefined});return {status:r.status,...await r.json()};}
async function definition(type){const name=`Carta ${type} ${prefix}`,created=await call('owner',{type:'boostCreate',reason:'Integração de cartas',definition:{name:name.slice(0,60),type,percent:50,minutes:60}},'/api/admin');assert.equal(created.status,200,created.error);return created.boosts.definitions.find(d=>d.name===name.slice(0,60));}
async function grant(user,boost,quantity,key=randomUUID()){const d=await call('owner',null,`/api/admin?view=player&id=${encodeURIComponent(id(user))}`);return call('owner',{type:'boostGrant',boostId:boost.id,target:id(user),quantity,expectedVersion:d.detail.version,reason:'Entregar cartas de teste',key},'/api/admin');}
test('boost management is admin-only, strictly validated and awards cards exactly once',async()=>{
 assert.equal((await call(null,null,'/api/admin?view=boosts')).status,401);assert.equal((await call('buyer',null,'/api/admin?view=boosts')).status,403);
 assert.equal((await call('owner',{type:'boostCreate',reason:'Teste',definition:{name:'Inválido',type:'xp',percent:999999,minutes:1}},'/api/admin')).status,400);
 const before=await call('buyer'),boost=await definition('xp'),key=randomUUID();
 const first=await grant('buyer',boost,3,key);assert.equal(first.status,200,first.error);const retry=await grant('buyer',boost,3,key);assert.equal(retry.status,200);assert.equal(retry.replayed,true);
 const owned=await call('buyer');assert.equal(owned.state.boostItems[boost.id].quantity,3);assert.equal(owned.state.gold,before.state.gold);
 const action={type:'activateBoost',boostId:boost.id,minerId:owned.state.miners[0].id,key:randomUUID()},results=await Promise.all([call('buyer',action),call('buyer',action)]);assert.ok(results.every(r=>r.status===200),JSON.stringify(results));
 const after=await call('buyer');assert.equal(after.state.boostItems[boost.id].quantity,2);assert.equal(after.state.activeBoosts.length,1);
 assert.equal((await call('buyer',{...action,key:randomUUID()})).status,400);
 assert.equal((await call('buyer',{type:'activateBoost',boostId:'fabricated',percent:9999,minutes:9999})).status,400);
 assert.equal((await call('owner',{type:'boostServer',boostId:boost.id,reason:'Teste origem'},'/api/admin','https://untrusted.test')).status,403);
});
test('all four types can target the server, overlap is guarded and every player receives the live events',async()=>{
 const boosts=[];for(const type of ['xp','drops','luck','speed'])boosts.push(await definition(type));
 for(const boost of boosts){const a={type:'boostServer',boostId:boost.id,reason:'Ativar evento de servidor',key:randomUUID()},results=await Promise.all([call('owner',a,'/api/admin'),call('owner',a,'/api/admin')]);assert.ok(results.every(r=>r.status===200),JSON.stringify(results));assert.equal((await call('owner',{...a,key:randomUUID()},'/api/admin')).status,400);}
 let player=await call('other');assert.equal(player.status,200);assert.deepEqual(player.state.serverBoosts.map(b=>b.type).sort(),['drops','luck','speed','xp']);assert.ok(player.state.serverBoosts.every(b=>b.start<=player.now&&b.end>player.now));
 for(const boost of boosts){const r=await grant('other',boost,1);assert.equal(r.status,200,r.error);const activated=await call('other',{type:'activateBoost',boostId:boost.id,minerId:player.state.miners[0].id});assert.equal(activated.status,200,activated.error);}
 player=await call('other');assert.equal(player.state.activeBoosts.length,4);assert.ok(Object.values(player.state.boostItems).every(c=>c.quantity===0));
});
test('five-chest API operations are atomic across retries and simultaneous tabs',async()=>{
 await call('chests');for(const [kind,itemId] of [['chest','expedition-chest'],['chestKey','expedition-key']]){const d=await call('owner',null,`/api/admin?view=player&id=${encodeURIComponent(id('chests'))}`);const r=await call('owner',{type:'stock',target:id('chests'),expectedVersion:d.detail.version,reason:'Preparar abertura múltipla',kind,itemId,quantity:5,mode:'set'},'/api/admin');assert.equal(r.status,200,r.error);}
 const a={type:'openChest',family:'mining',quantity:5,key:randomUUID()},results=await Promise.all([call('chests',a),call('chests',a)]);assert.ok(results.every(r=>r.status===200),JSON.stringify(results));
 let current=await call('chests');assert.equal(current.state.chestLoot.pending.receipts.length,5);assert.equal(current.state.chestLoot.chests,0);assert.equal(current.state.chestLoot.keys,0);assert.equal(current.state.miners.length,6);
 assert.equal((await call('chests',{type:'openChest',family:'mining',quantity:5})).status,400);
 await call('chests',{type:'acknowledgeChest',id:a.key});await call('chests',a);current=await call('chests');assert.equal(current.state.chestLoot.pending,null);assert.equal(current.state.miners.length,6);
});
