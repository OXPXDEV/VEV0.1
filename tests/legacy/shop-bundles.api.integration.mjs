import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Local Worker only.');
const prefix=`bundle-${randomUUID()}`;
const headers=user=>({...user?{'oai-authenticated-user-id':user==='owner'?'admin-api-owner':`${prefix}-${user}`,'oai-authenticated-user-email':`${user}@sites.test`}:{},Origin:base});
async function call(user,a,path='/api/game'){const r=await fetch(base+path,{method:a?'POST':'GET',headers:{...headers(user),'Content-Type':'application/json'},body:a?JSON.stringify({key:randomUUID(),...a}):undefined});return {status:r.status,...await r.json()};}
test('bundle purchases atomically charge once, deliver all lines and settle concurrent stock',async()=>{
 const request={type:'shopOffer',reason:'Validar pacote misto',offer:{mode:'bundle',title:'Pacote de teste de integração',description:'Baú e chave juntos',items:[{catalogKey:'chest:expedition-chest',quantity:2},{catalogKey:'chestKey:expedition-key',quantity:3},{catalogKey:'ore:1',quantity:10}],price:50,currency:'lumita',stock:3,active:true,featured:false,sort:0}};
 const created=await call('owner',request,'/api/admin');assert.equal(created.status,200);const offer=created.shop.offers.find(x=>x.id===created.offerId);assert.equal(offer.kind,'bundle');
 const before=(await call('buyer')).state,key=randomUUID(),action={type:'shopBuy',id:offer.id,version:offer.version,packs:2,key,items:[{catalogKey:'gold',quantity:9999}],price:1};
 const results=await Promise.all([call('buyer',action),call('buyer',action)]);assert.ok(results.every(x=>x.status===200),JSON.stringify(results.map(x=>({status:x.status,error:x.error}))));const after=(await call('buyer')).state;assert.equal(after.lumita,before.lumita-100);assert.equal(after.chestLoot.chests,4);assert.equal(after.chestLoot.keys,6);assert.equal(after.ores[1],20);assert.equal(after.gold,before.gold);
 const race=await Promise.all(['race-a','race-b'].map(user=>call(user,{...action,key:randomUUID(),packs:1})));assert.equal(race.filter(x=>x.status===200).length,1);
 const shop=await call('buyer',null,'/api/game?section=shop');assert.equal(shop.orders.filter(x=>x.id===`${prefix}-buyer:${key}`).length,1);assert.equal(shop.offers.find(x=>x.id===offer.id).stock,0);
 const uniqueCreated=await call('owner',{...request,offer:{...request.offer,items:[{catalogKey:'chest:unique-chest',quantity:1},{catalogKey:'ore:1',quantity:2}],stock:1}},'/api/admin'),unique=uniqueCreated.shop.offers.find(x=>x.id===uniqueCreated.offerId),purchase={type:'shopBuy',id:unique.id,version:unique.version,packs:1};
 assert.equal((await call('unique-buyer',purchase)).status,409);const bought=await call('unique-buyer',{...purchase,rewardVersion:uniqueCreated.shop.uniqueSettings.version});assert.equal(bought.status,200);assert.equal(bought.state.chestLoot.uniqueChests,1);assert.equal(bought.state.ores[1],2);
});
test('cover upload is admin-only, same-origin and persists bytes in authenticated file storage',async()=>{
 const bytes=await readFile(new URL('../public/art/exploration-island.png',import.meta.url));
 const upload=async(user,origin=base,contents=bytes,mime='image/png')=>{const f=new FormData();f.append('cover',new Blob([contents],{type:mime}),'cover.png');return fetch(base+'/api/admin/shop-cover',{method:'POST',headers:{...headers(user),Origin:origin},body:f});};
 for(const user of [null,'buyer']){const r=await upload(user,base,bytes.subarray(0,32));assert.equal(r.status,user?403:401,await r.text());}
 let r=await upload('owner','https://untrusted.test',bytes.subarray(0,32));assert.equal(r.status,403);await r.arrayBuffer();r=await upload('owner',base,Buffer.from('<svg/>'));assert.equal(r.status,400);await r.arrayBuffer();
 r=await upload('owner');assert.equal(r.status,200);const {cover}=await r.json();assert.match(cover,/^\/api\/shop-covers\/.*\.png$/);
 const anon=await fetch(base+cover);assert.equal(anon.status,401);await anon.arrayBuffer();const image=await fetch(base+cover,{headers:headers('buyer')});assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/png');assert.equal(createHash('sha256').update(Buffer.from(await image.arrayBuffer())).digest('hex'),createHash('sha256').update(bytes).digest('hex'));
 const saved=await call('owner',{type:'shopOffer',reason:'Salvar capa de teste',offer:{catalogKey:'ore:1',quantity:10,title:'Oferta com capa',description:'',cover,price:5,currency:'gold',stock:1,active:true,featured:false,sort:0}},'/api/admin');assert.equal(saved.status,200);assert.equal(saved.shop.offers.find(x=>x.id===saved.offerId).item.cover,cover);
 const offer=saved.shop.offers.find(x=>x.id===saved.offerId),before=(await call('cover-buyer')).state,bought=await call('cover-buyer',{type:'shopBuy',id:offer.id,version:offer.version,packs:1});assert.equal(bought.status,200);assert.equal(bought.state.gold,before.gold-5);assert.equal(bought.state.ores[1],10);
});
