import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.TEST_GAME_URL||'http://127.0.0.1:8788';if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Local Worker only.');
async function post(a){const r=await fetch(base+'/api/admin',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','oai-authenticated-user-id':'admin-api-owner','oai-authenticated-user-email':'owner@sites.test'},body:JSON.stringify({key:randomUUID(),...a})});return {status:r.status,...await r.json()};}
test('creating a bonus card without an unrelated audit reason succeeds and remains audited',async()=>{
 const name=`Carta de XP ${randomUUID().slice(0,8)}`,a={type:'boostCreate',reason:'',definition:{name,type:'xp',percent:25,minutes:60},key:randomUUID()},r=await post(a);
 assert.equal(r.status,200,r.error);assert.ok(r.boosts.definitions.some(x=>x.name===name));assert.ok(r.boosts.audit.some(x=>x.action==='boostCreate'&&x.reason.includes(name)));
 const repeat=await post(a);assert.equal(repeat.status,200);assert.equal(repeat.boosts.definitions.filter(x=>x.name===name).length,1);
});
test('creating a store bundle without an audit reason saves contents, cover and final price',async()=>{
 const title=`Pacote iniciante ${randomUUID().slice(0,8)}`,r=await post({type:'shopOffer',offer:{mode:'bundle',title,description:'Baús e chaves',items:[{catalogKey:'chest:expedition-chest',quantity:5},{catalogKey:'chestKey:expedition-key',quantity:5}],price:500,currency:'lumita',stock:-1,active:true,featured:true,sort:500}});
 assert.equal(r.status,200,r.error);const offer=r.shop.offers.find(o=>o.id===r.offerId);assert.equal(offer.title,title);assert.equal(offer.item.bundle.length,2);assert.equal(offer.item.bundle[0].quantity,5);assert.equal(offer.price,500);assert.ok(r.shop.audit.some(x=>x.action==='shopOffer'&&x.reason.includes(title)));
});
test('an explicit audit reason remains mandatory for player balance changes',async()=>{
 const r=await post({type:'profile',target:'admin-api-owner',reason:'',gold:999999});assert.equal(r.status,400);assert.match(r.error,/motivo/i);
});
