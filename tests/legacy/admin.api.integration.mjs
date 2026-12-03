import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Admin write tests require an isolated local Worker.');
const owner='admin-api-owner',target=`admin-api-player-${randomUUID()}`;
async function call(user,path='/api/admin',a,origin=base){
 const headers=a?{'Content-Type':'application/json',Origin:origin,Connection:'close'}:{Connection:'close'};if(user){headers['oai-authenticated-user-id']=user;headers['oai-authenticated-user-email']=user+'@sites.test';}
 const r=await fetch(base+path,{method:a?'POST':'GET',headers,signal:AbortSignal.timeout(10000),body:a?JSON.stringify(a):undefined});const raw=await r.text();let data;try{data=JSON.parse(raw);}catch{data={error:raw};}return {status:r.status,...data};
}
const detail=async(id=target)=>(await call(owner,'/api/admin?view=player&id='+encodeURIComponent(id))).detail;
const mutate=async(a,id=target)=>{const d=await detail(id);return call(owner,'/api/admin',{key:randomUUID(),reason:'Teste de integração',target:id,expectedVersion:d.version,...a});};

test('admin manages the full player lifecycle, with replay, CAS, escrow and audit-safe restore',async()=>{
 assert.equal((await call(target,'/api/game')).status,200);assert.equal((await call(owner,'/api/game')).status,200);
 assert.equal((await call(owner,'/api/admin?view=players&q='+target)).players.length,1);
 const before=await detail(),key=randomUUID(),a={type:'stock',kind:'chest',mode:'add',quantity:3,target,expectedVersion:before.version,key,reason:'Recompensa ausente'};
 assert.equal((await call(owner,'/api/admin',a)).status,200);assert.equal((await call(owner,'/api/admin',a)).status,200);assert.equal((await detail()).state.chestLoot.chests,3);
 assert.equal((await call(owner,'/api/admin',{...a,key:randomUUID()})).status,409);assert.equal((await detail()).state.chestLoot.chests,3);
 const snapshot=await detail();const invalid=await mutate({type:'stock',kind:'ore',itemId:1,mode:'add',quantity:'100'});assert.equal(invalid.status,400);assert.equal((await detail()).version,snapshot.version);
 const profile=await mutate({type:'profile',name:'Jogador gerenciado',gold:5000,lumita:2000});assert.equal(profile.status,200);assert.equal(profile.detail.state.gold,5000);
 const restored=await mutate({type:'restore',auditId:profile.auditId});assert.equal(restored.status,200);assert.equal(restored.detail.state.gold,snapshot.state.gold);
 const grant=await mutate({type:'grantMiner',skin:89,rarity:5,passive:3,level:20,quantity:2});assert.equal(grant.status,200);assert.equal(grant.detail.state.miners.length,3);
 assert.equal((await mutate({type:'grantTool',uniqueId:'brasa-0',quantity:2,slots:3})).status,200);
 const d=await detail(),tool=d.state.tools[0],miner=d.state.miners[1];assert.equal((await mutate({type:'team',action:{type:'assign',id:miner.id,slot:1}})).status,200);
 assert.equal((await mutate({type:'team',action:{type:'equip',id:miner.id,toolId:tool.id}})).status,200);
 assert.equal((await mutate({type:'editTool',id:tool.id,slots:3,enchantments:[{slot:0,essence:'firmeza'}]})).status,200);
 assert.equal((await mutate({type:'progression',depth:1000,currentDepth:1000,slots:20})).status,200);
 const unsafe=await mutate({type:'profile',gold:9999});await call(target,'/api/game');assert.equal((await mutate({type:'restore',auditId:unsafe.auditId})).status,409);
 assert.equal((await mutate({type:'suspend',suspended:true})).status,200);const suspended=await detail();assert.equal((await call(target,'/api/game',{type:'daily',key:randomUUID()})).status,400);
 const frozen=await call(target,'/api/game');assert.equal(frozen.state.lastAt>suspended.state.lastAt,true);assert.equal(frozen.state.onlineUntil,0);assert.equal(frozen.state.miners[0].xp,suspended.state.miners[0].xp);
 assert.equal((await mutate({type:'suspend',suspended:false})).status,200);assert.equal((await mutate({type:'suspend',suspended:true},owner)).status,400);
 const list=await call(target,'/api/game',{type:'list',kind:'chest',quantity:2,price:40,currency:'gold',key:randomUUID()});assert.equal(list.status,200);
 let offers=(await detail()).listings.filter(x=>x.status==='active'),listing=offers[0];assert.ok(listing);
 const cancelled=await mutate({type:'cancelListing',listingId:listing.id});assert.equal(cancelled.status,200);assert.equal(cancelled.detail.state.chestLoot.chests,3);
 const undo=await mutate({type:'restore',auditId:cancelled.auditId});assert.equal(undo.status,200);assert.equal(undo.detail.state.chestLoot.chests,1);assert.equal(undo.detail.listings.find(x=>x.id===listing.id).status,'active');
 const resetFail=await mutate({type:'reset'});assert.equal(resetFail.status,400);
 const reset=await mutate({type:'reset',confirmation:'RESETAR'});assert.equal(reset.status,200);assert.equal(reset.detail.state.miners.length,1);assert.equal(reset.detail.state.gold,120);assert.equal(reset.detail.listings.filter(x=>x.status==='active').length,0);
 const restoreReset=await mutate({type:'restore',auditId:reset.auditId});assert.equal(restoreReset.status,200);assert.equal(restoreReset.detail.state.miners.length,3);assert.equal(restoreReset.detail.listings.filter(x=>x.status==='active').length,1);
 const audit=await call(owner,'/api/admin?view=audit&q='+target);assert.ok(audit.audit.length>=10);assert.ok(audit.audit.every(x=>x.actor===owner&&x.reason&&x.target===target));assert.equal('before_state' in audit.audit[0],false);
 const overview=await call(owner);assert.equal(overview.status,200);assert.ok(overview.stats.players>=2);
 const market=await call(owner,'/api/admin?view=market');assert.equal(market.status,200);assert.ok(market.listings.some(x=>x.id===listing.id));
});

test('concurrent adjustments and a purchase racing admin cancellation preserve one owner',async()=>{
 const seller='admin-race-'+randomUUID(),buyer='admin-buyer-'+randomUUID();
 await call(seller,'/api/game');await call(buyer,'/api/game');
 const d=await detail(seller),baseAction={target:seller,expectedVersion:d.version,reason:'Concorrência no teste',type:'stock',kind:'chest',mode:'add',quantity:1};
 const a={...baseAction,key:randomUUID()},same=await Promise.all([call(owner,'/api/admin',a),call(owner,'/api/admin',a)]);
 assert.ok(same.some(x=>x.status===200));assert.ok(same.every(x=>[200,409].includes(x.status)));assert.equal((await detail(seller)).state.chestLoot.chests,1);
 const snapshot=await detail(seller),edits=await Promise.all([4444,5555].map(gold=>call(owner,'/api/admin',{key:randomUUID(),type:'profile',gold,target:seller,expectedVersion:snapshot.version,reason:'CAS concorrente'})));
 assert.equal(edits.filter(x=>x.status===200).length,1);assert.equal(edits.filter(x=>x.status===409).length,1);assert.equal((await detail(seller)).version,snapshot.version+1);
 assert.equal((await call(seller,'/api/game',{type:'list',kind:'chest',quantity:1,price:10,currency:'gold',key:randomUUID()})).status,200);
 const listed=await detail(seller),l=listed.listings.find(x=>x.status==='active');
 const race=await Promise.all([call(owner,'/api/admin',{key:randomUUID(),target:seller,expectedVersion:listed.version,type:'cancelListing',listingId:l.id,reason:'Retirada em concorrência'}),call(buyer,'/api/game',{key:randomUUID(),type:'buy',id:l.id})]);
 assert.equal(race.filter(x=>x.status===200).length,1);assert.ok(race.every(x=>[200,400,409].includes(x.status)));
 const sellerAfter=await detail(seller),buyerAfter=await detail(buyer);assert.equal(sellerAfter.state.chestLoot.chests+buyerAfter.state.chestLoot.chests,1);assert.equal(sellerAfter.listings[0].status,race[0].status===200?'cancelled':'sold');
});

test('admin APIs reject anonymous, ordinary users and actor forgery',async()=>{
 assert.equal((await call(null)).status,401);
 assert.equal((await call('intruder')).status,403);
 assert.equal((await call('intruder','/api/admin',{actor:owner,type:'profile'})).status,403);
});
