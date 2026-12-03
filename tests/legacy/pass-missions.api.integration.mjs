import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Local Worker only.');
const user=`missions-${randomUUID()}`,owner='admin-api-owner';
async function call(id,path='/api/game',body){const r=await fetch(base+path,{method:body?'POST':'GET',headers:{Origin:base,'Content-Type':'application/json','oai-authenticated-user-id':id,'oai-authenticated-user-email':`${id}@sites.test`},body:body?JSON.stringify({key:randomUUID(),...body}):undefined});return {status:r.status,...await r.json()};}
test('existing active pass upgrades once to 10/10/20, accepts monthly edits and awards monthly points only once',async()=>{
 const first=await call(user,'/api/game?section=pass');assert.equal(first.status,200,first.error);const c=first.battlePass.config;
 assert.deepEqual(['daily','weekly','monthly'].map(p=>c.missions.filter(m=>m.period===p).length),[10,10,20]);
 const reads=await Promise.all([call(user,'/api/game?section=pass'),call(user,'/api/game?section=pass')]);assert.ok(reads.every(x=>x.status===200));assert.ok(reads.every(x=>x.battlePass.config.version===c.version));
 const config={...c,missions:c.missions.map(m=>m.period==='monthly'&&m.metric==='crafted'?{...m,target:1,xp:77}:m)},saved=await call(owner,'/api/admin',{type:'passConfig',reason:'Validar missão mensal',expectedVersion:c.version,expectedSeason:c.id,config});assert.equal(saved.status,200,saved.error);
 let detail=(await call(owner,`/api/admin?view=player&id=${user}`)).detail;let granted=await call(owner,'/api/admin',{type:'stock',target:user,expectedVersion:detail.version,reason:'Preparar forja para missão',kind:'ore',itemId:1,quantity:100,mode:'add',discover:true});assert.equal(granted.status,200,granted.error);
 const crafted=await call(user,'/api/game',{type:'craft',tier:0,quantity:1});assert.equal(crafted.status,200,crafted.error);
 const view=await call(user,'/api/game?section=pass'),m=view.battlePass.missions.find(m=>m.period==='monthly'&&m.metric==='crafted');assert.equal(m.ready,true);assert.equal(m.count,1);
 const a={type:'passMission',season:c.id,configVersion:saved.pass.config.version,id:m.id,key:randomUUID()},claims=await Promise.all([call(user,'/api/game',a),call(user,'/api/game',a)]);assert.ok(claims.every(x=>x.status===200),JSON.stringify(claims));
 const after=await call(user,'/api/game?section=pass');assert.equal(after.battlePass.progress.xp,77);assert.equal(after.battlePass.missions.find(x=>x.id===m.id).claimed,true);assert.equal((await call(user,'/api/game',{...a,key:randomUUID()})).status,400);
 // Restore configuration while retaining the installed mission pack and its migration marker.
 const restore=await call(owner,'/api/admin',{type:'passConfig',reason:'Concluir validação mensal',expectedVersion:saved.pass.config.version,expectedSeason:c.id,config:c});assert.equal(restore.status,200,restore.error);
});
