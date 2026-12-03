import test from 'node:test';
import assert from 'node:assert/strict';
import {SHOP_ITEMS,validateShopOffer,grantShopPurchase,quoteShopPurchase,shopPurchaseLimit} from '../lib/game/shop.mjs';
import {createState} from '../lib/game/engine.mjs';
import {GOLD_LIMIT} from '../lib/game/catalog.mjs';
import {coverFileType,coverObjectKey,MAX_COVER_BYTES} from '../lib/game/shop-covers.mjs';
const offer=(key='chest:unique-chest',extra={})=>validateShopOffer({catalogKey:key,title:'Oferta de teste',description:'',quantity:1,price:100,currency:'lumita',stock:-1,active:true,featured:false,sort:0,...extra});
const bundle=(items,extra={})=>offer('ore:1',{mode:'bundle',items,...extra});

test('mixed bundles charge once and deliver every canonical item with independent identities',()=>{
 const s=createState('bundle','Tester',1000);s.lumita=10000;
 const o=bundle([{catalogKey:'ore:1',quantity:70},{catalogKey:'chest:expedition-chest',quantity:2},{catalogKey:'chestKey:expedition-key',quantity:2},{catalogKey:'miner:90',quantity:1,rarity:4,level:10,passive:1},{catalogKey:'miner:90',quantity:1,rarity:3,level:2,passive:0},{catalogKey:'exclusive:aether-clock',quantity:1,slots:3},{catalogKey:'essence:firmeza',quantity:4}]);
 const before=structuredClone(s),g=grantShopPurchase(s,o,2,'one-operation',2000);
 assert.equal(g.state.lumita,9800);assert.equal(g.state.ores[1],140);assert.equal(g.state.chestLoot.chests,4);assert.equal(g.state.chestLoot.keys,4);assert.equal(g.state.essences.firmeza,8);assert.equal(g.delivered.items.length,7);assert.equal(g.quote.units,162);
 const miners=g.delivered.items.filter(x=>x.kind==='miner').flatMap(x=>x.miners);assert.equal(new Set(miners.map(x=>x.id)).size,4);assert.equal(miners.filter(x=>x.rarity===4&&x.level===10&&x.passive===1).length,2);
 assert.equal(g.delivered.items.find(x=>x.kind==='tool').tools[0].slots,3);assert.deepEqual(s,before);assert.deepEqual(grantShopPurchase(s,o,2,'one-operation',2000),g);
});
test('bundle validation rejects skipped contents, unsafe covers and aggregate delivery limits',()=>{
 for(const items of [[],[{catalogKey:'ore:1',quantity:1}],Array.from({length:21},()=>({catalogKey:'ore:1',quantity:1})),[{catalogKey:'fake',quantity:1},{catalogKey:'ore:1',quantity:1}]])assert.throws(()=>bundle(items));
 assert.throws(()=>bundle([{catalogKey:'miner:0',quantity:15},{catalogKey:'miner:1',quantity:6}]));
 const items=[{catalogKey:'chest:unique-chest',quantity:1},{catalogKey:'ore:1',quantity:10}];assert.throws(()=>bundle(items,{currency:'gold'}));
 for(const cover of ['https://elsewhere.test/x.png','data:image/png;base64,AAAA','/api/shop-covers/../secret'])assert.throws(()=>bundle(items,{cover}));
 const o=bundle([{catalogKey:'miner:0',quantity:10},{catalogKey:'miner:1',quantity:10}]);assert.equal(shopPurchaseLimit(o),1);assert.throws(()=>grantShopPurchase({...createState('limit','Tester',1000),lumita:10000},o,2,'many',2000));
 const s=createState('overflow','Tester',1000);s.gold=GOLD_LIMIT;const copy=structuredClone(s);assert.throws(()=>grantShopPurchase(s,bundle([{catalogKey:'ore:1',quantity:10},{catalogKey:'gold',quantity:1}]),1,'fail',2000));assert.deepEqual(s,copy);
});
test('cover uploads restrict file bytes and paths to supported images',()=>{
 assert.deepEqual(coverFileType(new Uint8Array([137,80,78,71,13,10,26,10]),'image/png'),{mime:'image/png',extension:'png'});
 assert.throws(()=>coverFileType(new TextEncoder().encode('<svg onload="alert(1)"/>'),'image/png'));assert.throws(()=>coverFileType(new Uint8Array([255,216,255]),'image/png'));assert.throws(()=>coverFileType(new Uint8Array(MAX_COVER_BYTES+1),'image/png'));
 assert.equal(coverObjectKey('00000000-0000-4000-8000-000000000000.png'),'shop-covers/00000000-0000-4000-8000-000000000000.png');assert.equal(coverObjectKey('../x.png'),null);
});
test('all catalog kinds, including eight exclusives, deliver canonical real items',()=>{
 for(const def of SHOP_ITEMS){const s=createState('shop','Tester',1000);s.gold=s.lumita=1e6;const o=offer(def.key),g=grantShopPurchase(s,o,1,'trusted:'+def.key,2000);assert.equal(g.quote.total,100);assert.equal(g.delivered.quantity,1);assert.equal(g.delivered.name,def.name);assert.equal(g.state.lumita,999900);assert.equal(s.lumita,1e6);}
});
test('prices, stocks, currencies, pack counts and fake catalog entries are validated strictly',()=>{
 for(const value of [-1,0,.5,'10',true,null,1e13])assert.throws(()=>offer('ore:1',{price:value}));assert.throws(()=>offer('fake'));assert.throws(()=>offer('chest:unique-chest',{currency:'gold'}));assert.throws(()=>offer('ore:1',{stock:-2}));
 const s=createState('s','Tester',1000),o=offer('ore:1',{currency:'gold',stock:2,quantity:5,price:10});for(const packs of [0,-1,.5,'1',null,3])assert.throws(()=>quoteShopPurchase(s,o,packs));assert.equal(shopPurchaseLimit(o),2);const g=grantShopPurchase(s,o,2,'batch',2000);assert.equal(g.state.gold,100);assert.equal(g.state.ores[1],10);assert.deepEqual(g.state.minedOres,{});
 assert.throws(()=>quoteShopPurchase(s,{...o,active:0},1));assert.throws(()=>quoteShopPurchase(s,{...o,archived:1},1));assert.throws(()=>quoteShopPurchase({...s,adminSuspended:true},o,1));assert.throws(()=>quoteShopPurchase({...s,gold:0},o,1));
});
test('bulk miner/tool deliveries have independent IDs and preserve caps and configured attributes',()=>{
 const s=createState('bulk','Tester',1000);s.lumita=10000;let o=offer('miner:90',{quantity:2,rarity:4,level:20,passive:1}),g=grantShopPurchase(s,o,3,'miner-batch',2000);assert.equal(g.delivered.miners.length,6);assert.equal(new Set(g.delivered.miners.map(x=>x.id)).size,6);assert.ok(g.delivered.miners.every(x=>x.level===20&&x.passive===1&&x.exclusiveId==='auron'&&!x.active));
 o=offer('exclusive:obsidian-sun',{quantity:2,slots:3});g=grantShopPurchase(s,o,2,'tool-batch',2000);assert.equal(g.delivered.tools.length,4);assert.equal(new Set(g.delivered.tools.map(x=>x.id)).size,4);assert.ok(g.delivered.tools.every(x=>x.slots===3&&x.exclusiveId==='obsidian-sun'&&x.enchantments.length===1));
 assert.throws(()=>grantShopPurchase(s,offer('miner:0',{quantity:20}),2,'bad',2000));
});
