import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {UNIQUE_REWARDS} from '../../lib/game/unique-chest.mjs';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Local Worker only.');
const identity=user=>user==='owner'?'admin-api-owner':`shop-api-${user}`;
async function call(user,a,path='/api/game'){const headers={'Content-Type':'application/json',Origin:base};if(user){headers['oai-authenticated-user-id']=identity(user);headers['oai-authenticated-user-email']=`${user}@sites.test`;}const r=await fetch(base+path,{method:a?'POST':'GET',headers,body:a?JSON.stringify({key:randomUUID(),...a}):undefined,signal:AbortSignal.timeout(15000)});return {status:r.status,...await r.json()};}
const shop=async user=>(await call(user,null,'/api/game?section=shop'));
const admin=async()=>(await call('owner',null,'/api/admin?view=shop')).shop;
const offer=async()=> (await shop('buyer')).offers.find(x=>x.id==='official-unique-chest');
async function editOffer(fields={},id='official-unique-chest',extra={}){const s=await admin(),o=s.offers.find(x=>x.id===id);return call('owner',{type:'shopOffer',id,expectedVersion:o.version,expectedSold:o.sold,reason:'Teste de preços e estoque',offer:{...o,...o.item,active:!!o.active,featured:!!o.featured,...fields},...extra},'/api/admin');}
async function config(force,range={}){const s=await admin();return call('owner',{type:'shopConfig',expectedVersion:s.uniqueSettings.version,reason:'Teste de recompensas configuráveis',config:{...s.uniqueSettings,weights:Object.fromEntries(UNIQUE_REWARDS.map(x=>[x.id,x.id===force?100:0])),...range}},'/api/admin');}
async function buy(user,packs=1,extra={}){const s=await shop(user),o=s.offers.find(x=>x.id==='official-unique-chest');return call(user,{type:'shopBuy',id:o.id,version:o.version,packs,rewardVersion:s.uniqueSettings.version,...extra});}
async function open(user,extra={}){const s=await shop(user);return call(user,{type:'openChest',family:'unique',rewardVersion:s.uniqueSettings.version,...extra});}
test('official stock, edits, bulk purchases, idempotence and concurrent buyers are atomic',async()=>{
 const seeded=await shop('buyer'),first=seeded.offers.find(x=>x.id==='official-unique-chest');assert.equal(first.currency,'lumita');assert.equal(first.price,1000);assert.equal(first.stock,-1);assert.equal(seeded.uniqueSettings.version,1);
 const edited=await editOffer({price:50,stock:3});assert.equal(edited.status,200);const snapshot=edited.shop.offers.find(x=>x.id===first.id);const before=(await call('buyer')).state,key=randomUUID();
 const responses=await Promise.all([buy('buyer',2,{key,price:1,currency:'gold',item:{catalogKey:'gold'}}),buy('buyer',2,{key})]);assert.ok(responses.every(x=>x.status===200));const after=(await call('buyer')).state;assert.equal(after.lumita,before.lumita-100);assert.equal(after.gold,before.gold);assert.equal(after.chestLoot.uniqueChests,2);assert.equal((await shop('buyer')).orders.length,1);assert.equal((await offer()).stock,1);
 const race=await Promise.all([buy('race-a'),buy('race-b')]);assert.equal(race.filter(x=>x.status===200).length,1);assert.equal((await offer()).stock,0);assert.equal((await admin()).stats.packs,3);
 const stale=await editOffer({price:1,stock:100},first.id,{expectedSold:snapshot.sold});assert.equal(stale.status,409);assert.equal((await offer()).price,50);
 assert.equal((await editOffer({stock:-1,price:75})).status,200);const latest=await offer();assert.equal((await buy('buyer',1,{version:snapshot.version})).status,409);assert.equal((await offer()).sold,latest.sold);
 const body={catalogKey:'ore:1',title:'Pacote de Pedra',description:'10 pedras',quantity:10,price:20,currency:'gold',stock:2,active:true,featured:false,sort:1};const created=await call('owner',{type:'shopOffer',reason:'Adicionar materiais',offer:body},'/api/admin');assert.equal(created.status,200);assert.ok(created.offerId);const o=created.shop.offers.find(x=>x.id===created.offerId),goldBefore=(await call('buyer')).state.gold;
 const bought=await call('buyer',{type:'shopBuy',id:o.id,version:o.version,packs:2});assert.equal(bought.status,200);assert.equal(bought.state.gold,goldBefore-40);assert.equal(bought.state.ores[1],20);assert.deepEqual(bought.state.minedOres,{});
 assert.equal((await editOffer({},created.offerId,{archived:true})).status,200);assert.ok(!(await shop('buyer')).offers.some(x=>x.id===created.offerId));assert.equal((await call('buyer',{type:'shopBuy',id:o.id,version:o.version,packs:1})).status,409);
 assert.equal((await editOffer({stock:5},created.offerId,{archived:false})).status,200);
});
test('live unique chest configuration controls all eight exclusives and exact Gold/key/chest quantities',async()=>{
 const changed=await config('gold',{gold:{min:777,max:777},keys:{itemId:'lurita-key',min:7,max:7},chests:{itemId:'lurita-chest',min:3,max:3}});assert.equal(changed.status,200);const before=(await call('buyer')).state;
 assert.equal((await open('buyer',{rewardVersion:1})).status,400);assert.equal((await call('buyer')).state.chestLoot.uniqueChests,before.chestLoot.uniqueChests);
 const key=randomUUID(),won=await open('buyer',{key});assert.equal(won.status,200);assert.equal(won.state.gold,before.gold+777);assert.equal(won.state.chestLoot.pending.prize.quantity,777);const receipt=won.state.chestLoot.pending;
 assert.equal((await config('keys')).status,200);const replay=await call('buyer',{type:'openChest',family:'unique',key,rewardVersion:receipt.settingsVersion});assert.equal(replay.status,200);assert.deepEqual(replay.state.chestLoot.pending,receipt);
 await call('buyer',{type:'acknowledgeChest',id:receipt.id});const keys=await open('buyer');assert.equal(keys.status,200);assert.equal(keys.state.chestLoot.luritaKeys,7);assert.equal(keys.state.chestLoot.pending.prize.itemId,'lurita-key');await call('buyer',{type:'acknowledgeChest',id:keys.state.chestLoot.pending.id});
 assert.equal((await config('chests')).status,200);assert.equal((await buy('buyer')).status,200);const boxes=await open('buyer');assert.equal(boxes.state.chestLoot.luritaChests,3);await call('buyer',{type:'acknowledgeChest',id:boxes.state.chestLoot.pending.id});
 for(const reward of UNIQUE_REWARDS.filter(x=>x.exclusive)){
  assert.equal((await config(reward.id)).status,200);assert.equal((await buy('buyer')).status,200);const result=await open('buyer');assert.equal(result.status,200);const prize=result.state.chestLoot.pending.prize;
  assert.equal(prize.kind,reward.kind);if(reward.kind==='miner'){assert.equal(prize.miner.exclusiveId,reward.id);assert.ok(prize.miner.passive>=0&&prize.miner.passive<6);}else{assert.equal(prize.tool.exclusiveId,reward.id);assert.equal(prize.tool.enchantments.length,1);}
  await call('buyer',{type:'acknowledgeChest',id:result.state.chestLoot.pending.id});
 }
 const configBefore=(await admin()).uniqueSettings;const bad=await call('owner',{type:'shopConfig',reason:'Configuração inválida',expectedVersion:configBefore.version,config:{...configBefore,gold:{min:100,max:2}}},'/api/admin');assert.equal(bad.status,400);assert.deepEqual((await admin()).uniqueSettings,configBefore);
 const stale=await call('owner',{type:'shopConfig',reason:'Edição antiga',expectedVersion:1,config:configBefore},'/api/admin');assert.equal(stale.status,409);
});
test('suspensions, invalid amounts, stale reward quotes and Gold resale cannot bypass purchase rules',async()=>{
 const before=(await call('reseller')).state;for(const packs of [0,-1,.5,'1',null,true,1000])assert.equal((await buy('reseller',packs)).status,400);assert.equal((await call('reseller')).state.lumita,before.lumita);
 assert.equal((await buy('reseller',1,{rewardVersion:1})).status,409);assert.equal((await buy('reseller')).status,200);
 const gold=await call('reseller',{type:'list',kind:'chest',itemId:'unique-chest',quantity:1,price:1,currency:'gold'});assert.equal(gold.status,400);assert.equal((await call('reseller')).state.chestLoot.uniqueChests,1);
 assert.equal((await call('reseller',{type:'list',kind:'chest',itemId:'unique-chest',quantity:1,price:101,currency:'lumita'})).status,200);const listing=(await call('reseller',null,'/api/game?section=market')).listings.find(x=>x.seller===identity('reseller'));assert.ok(listing);
 assert.equal((await call('collector',{type:'buy',id:listing.id})).status,200);assert.equal((await call('collector')).state.chestLoot.uniqueChests,1);
 const d=(await call('owner',null,'/api/admin?view=player&id='+identity('suspended'))).detail;assert.equal((await call('owner',{type:'suspend',target:d.id,expectedVersion:d.version,suspended:true,reason:'Suspensão de teste'},'/api/admin')).status,200);assert.equal((await buy('suspended')).status,400);
 const orders=(await shop('collector')).orders;assert.equal(orders.length,0);assert.ok((await admin()).orders.length>10);assert.ok((await admin()).audit.every(x=>x.actor==='admin-api-owner'));
});
test('only the main administrator can manage shop offers and rewards',async()=>{
 assert.equal((await call(null,null,'/api/game?section=shop')).status,401);assert.equal((await call('buyer',null,'/api/admin?view=shop')).status,403);
 assert.equal((await call('buyer',{type:'shopConfig',actor:'admin-api-owner',reason:'forged',config:{}},'/api/admin')).status,403);
});
