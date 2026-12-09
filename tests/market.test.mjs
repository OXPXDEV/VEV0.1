import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,applyAction,ownedTools} from '../lib/game/engine.mjs';
import {MARKET_CATEGORIES,MARKET_CURRENCIES,reserveMarketTools,receiveMarketTools,toolStock} from '../lib/game/market.mjs';
const fixture=()=>{const s=createState('market-tools','Market',1);s.gold=1000;s.ores[1]=100;s.minedOres[1]=true;applyAction(s,{type:'craft',tier:0,quantity:3},2);return s;};
test('market categories cover every inventory type and both currencies',()=>{
 assert.deepEqual(MARKET_CATEGORIES.map(c=>c.id),['wood','lumberjack','axe','forestMaterial','forestChest','fish','fisher','rod','fishingMaterial','fishingChest','ore','miner','tool','crystal','essence','chest','chestKey']);assert.deepEqual(MARKET_CURRENCIES.map(c=>c.id),['gold','lumita']);
});
test('tool lots reserve only free items and cancellation restores their exact identities',()=>{
 const s=fixture(),before=ownedTools(s).map(t=>t.id).sort();assert.deepEqual(toolStock(s).map(({tier,quantity})=>({tier,quantity})),[{tier:0,quantity:3}]);
 const item=reserveMarketTools(s,0,2);assert.equal(s.tools.length,1);assert.equal(item.tools.length,2);
 assert.throws(()=>applyAction(s,{type:'equip',id:s.miners[0].id,toolId:item.tools[0].id},3),/indisponível/);
 receiveMarketTools(s,item,2);assert.deepEqual(ownedTools(s).map(t=>t.id).sort(),before);
 assert.throws(()=>receiveMarketTools(s,item,2),/já está/);
});
test('delivery preserves every tool ID and cannot duplicate an equipped item',()=>{
 const s=fixture(),buyer=createState('buyer-tools','Buyer',1),item=reserveMarketTools(s,0,3);
 receiveMarketTools(buyer,item,3);assert.deepEqual(buyer.tools,item.tools);assert.equal(s.tools.length,0);
 applyAction(buyer,{type:'equip',id:buyer.miners[0].id,toolId:item.tools[0].id},3);
 const before=JSON.stringify(buyer);assert.throws(()=>receiveMarketTools(buyer,item,3));assert.equal(JSON.stringify(buyer),before);
});
test('invalid or unavailable tool quantities do not modify inventory',()=>{
 const s=fixture();for(const [tier,quantity]of [[0,0],[0,-1],[0,1.5],[0,4],[0,1001],[25,1]]){const before=JSON.stringify(s);assert.throws(()=>reserveMarketTools(s,tier,quantity));assert.equal(JSON.stringify(s),before);}
});
