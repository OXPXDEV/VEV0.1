import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {inventorySlots} from '../../lib/game/inventory.mjs';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Local Worker only.');
const user=n=>n==='owner'?'admin-api-owner':`pass-api-${n}`;
async function call(who,a,path='/api/game'){const headers={'Content-Type':'application/json',Origin:base};if(who){headers['oai-authenticated-user-id']=user(who);headers['oai-authenticated-user-email']=`${who}@sites.test`;}const response=await fetch(base+path,{method:a?'POST':'GET',headers,body:a?JSON.stringify({key:randomUUID(),...a}):undefined,signal:AbortSignal.timeout(15000)});return {status:response.status,...await response.json()};}
const view=async who=>call(who,null,'/api/game?section=pass');
const admin=async()=> (await call('owner',null,'/api/admin?view=pass')).pass;
async function edit(update={},type='passConfig'){const before=await admin();return call('owner',{type,expectedSeason:before.config.id,expectedVersion:before.config.version,config:{...before.config,...update},reason:'Verificação local do passe'},'/api/admin');}
async function action(who,a){const v=await view(who);return call(who,{...a,season:v.battlePass.config.id,configVersion:v.battlePass.config.version});}
test('administrators can edit missions, both reward tracks and VIP price, with version and audit protection',async()=>{
 const first=await admin();assert.equal(first.config.rewards.length,30);const changed=await edit({vipPrice:777,rewards:[{free:{catalogKey:'essence:firmeza',quantity:2},vip:{catalogKey:'miner:42',quantity:1,rarity:3,level:1,passive:-1}},{free:{catalogKey:'tool:0',quantity:1,slots:3},vip:{catalogKey:'chest:unique-chest',quantity:1}}],missions:[{id:'forge-mission',name:'Forja de teste',period:'daily',metric:'crafted',target:1,xp:200}]});assert.equal(changed.status,200);assert.equal(changed.pass.config.version,first.config.version+1);assert.equal(changed.pass.audit.length,1);
 assert.equal((await call('owner',{type:'passConfig',expectedSeason:first.config.id,expectedVersion:first.config.version,config:first.config,reason:'Edição antiga'},'/api/admin')).status,409);
 const bad=await edit({vipPrice:-1});assert.equal(bad.status,400);assert.equal((await admin()).config.vipPrice,777);
});
test('only real activity completes missions; concurrent mission claims award points once',async()=>{
 const before=await view('buyer');assert.equal(before.battlePass.progress.xp,0);assert.equal((await action('buyer',{type:'passMission',id:'forge-mission',xp:99999})).status,400);
 assert.equal((await call('buyer',{type:'craft',tier:0,quantity:1})).status,200);const ready=await view('buyer');assert.equal(ready.battlePass.missions[0].count,1);
 const results=await Promise.all([action('buyer',{type:'passMission',id:'forge-mission'}),action('buyer',{type:'passMission',id:'forge-mission'})]);assert.equal(results.filter(x=>x.status===200).length,1);assert.equal(results.filter(x=>x.status===400).length,1);assert.equal((await view('buyer')).battlePass.progress.xp,200);
 assert.equal((await action('buyer',{type:'passReward',track:'vip',level:1})).status,400);
});
test('free prizes, VIP payment, retroactive items and simultaneous bulk claims deliver exactly once',async()=>{
 let v=await view('buyer'),key=randomUUID(),a={type:'passReward',track:'free',level:1,key,season:v.battlePass.config.id,configVersion:v.battlePass.config.version};const claim=await Promise.all([call('buyer',a),call('buyer',a)]);assert.ok(claim.every(x=>x.status===200));assert.equal((await view('buyer')).state.essences.firmeza,2);
 assert.equal((await action('buyer',{type:'passVip',price:1,currency:'lumita'})).status,409);const before=(await view('buyer')).state.lumita;key=randomUUID();const pay=await Promise.all([action('buyer',{type:'passVip',key,price:777,currency:'lumita'}),action('buyer',{type:'passVip',key,price:777,currency:'lumita'})]);assert.ok(pay.every(x=>x.status===200));assert.equal((await view('buyer')).state.lumita,before-777);
 const all=await Promise.all([action('buyer',{type:'passClaimAll'}),action('buyer',{type:'passClaimAll'})]);assert.equal(all.filter(x=>x.status===200).length,1);const after=await view('buyer');assert.equal(after.battlePass.progress.rewards.length,4);assert.equal(after.state.chestLoot.uniqueChests,1);assert.equal(after.state.miners.length,2);assert.equal(after.state.miners.at(-1).rarity,3);assert.equal(after.state.tools.length,2);assert.ok(inventorySlots(after.state,'tools').some(x=>x.items.some(t=>t.slots===3)));assert.equal(after.state.essences.firmeza,2);assert.equal(after.battlePass.progress.vip,true);
 const ledger=(await call('buyer',null,'/api/game?section=history')).history;assert.equal(ledger.filter(x=>x.kind==='passVip').length,1);assert.equal((await action('buyer',{type:'passClaimAll'})).status,400);assert.equal((await view('other')).battlePass.progress.vip,false);
});
test('a new season archives previous entitlements and starts its own missions, XP and purchases',async()=>{
 const before=await admin(),old=before.config.id,newId='season-'+randomUUID();const saved=await edit({id:newId,name:'Nova expedição de teste',startsAt:Date.now()-1000,endsAt:Date.now()+86400000},'passNewSeason');assert.equal(saved.status,200);assert.equal(saved.pass.seasons.length,2);assert.equal(saved.pass.seasons.find(x=>x.id===old).active,0);let v=await view('buyer');assert.equal(v.battlePass.progress.xp,0);assert.equal(v.battlePass.progress.vip,false);assert.deepEqual(v.battlePass.progress.rewards,[]);assert.equal(v.battlePass.missions[0].count,0);assert.equal(v.state.chestLoot.uniqueChests,1);
 const stale=await call('buyer',{type:'passVip',season:old,configVersion:before.config.version,price:777,currency:'lumita'});assert.equal(stale.status,409);assert.equal((await view('buyer')).state.lumita,v.state.lumita);
});
test('anonymous users and ordinary players cannot edit the battle pass',async()=>{assert.equal((await call(null,null,'/api/game?section=pass')).status,401);assert.equal((await call('buyer',null,'/api/admin?view=pass')).status,403);assert.equal((await call('buyer',{type:'passConfig',actor:'admin-api-owner',config:{}},'/api/admin')).status,403);});
