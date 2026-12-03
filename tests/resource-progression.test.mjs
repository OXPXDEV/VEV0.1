import test from 'node:test';
import assert from 'node:assert/strict';
import {BALANCE_VERSION,DEPTH_COSTS,blockHours} from '../lib/game/balance.mjs';
import {createState,migrateState,applyAction,settle,createToolItem,createMiner} from '../lib/game/engine.mjs';
import {unlockQuote,saleProgressionWarning} from '../lib/game/resource-progression.mjs';
import {levelThreshold,unlockedMineLevel} from '../lib/game/mine-levels.mjs';
import {oreSaleQuote} from '../lib/game/ore-sales.mjs';
import {TOOLS,RESOURCES} from '../lib/game/catalog.mjs';
const fund=s=>{for(const r of unlockQuote(s).requirements)s.ores[r.id]=r.quantity+13;};
const pay=s=>applyAction(s,{type:'unlockDepth',depth:s.unlockedDepth,balanceVersion:BALANCE_VERSION},s.lastAt);

test('1000 material gates use only Stone and the accessible source ore, preserving the original calibration weights',()=>{
 assert.equal(DEPTH_COSTS.length,1000);assert.ok(Math.abs(DEPTH_COSTS.reduce((n,r)=>n+r.targetHours,0)-1620)<1e-8);assert.equal(blockHours(1),12);
 for(const c of DEPTH_COSTS){assert.equal(c.requirements[0].id,1);assert.equal(RESOURCES[c.requirements[1].id-1].mineId,c.mine);assert.ok(c.requirements.every(r=>Number.isSafeInteger(r.quantity)&&r.quantity>0));}
 assert.ok(TOOLS[1].recipe.every(([id])=>(RESOURCES[id-1].mineId||1)===1));
});
test('time and historical exploration XP alone never grant or pay a depth',()=>{
 const s=createState('manual-depth','Manual',1);s.onlineUntil=1e9;s.explorationXP=1e9;settle(s,36000001);assert.equal(s.unlockedDepth,1);assert.equal(s.rank,1);assert.equal(s.mineLevel,1);assert.equal(s.autoUnlock,false);
});
test('manual material payment deducts exact quantities once, preserves locks and rejects stale quotes',()=>{
 const s=createState('pay-depth','Pay',1);fund(s);s.lockedOres[101]=true;const q=unlockQuote(s),gold=s.gold;
 pay(s);assert.equal(s.unlockedDepth,2);assert.equal(s.mineLevel,2);for(const r of q.requirements)assert.equal(s.ores[r.id],13);assert.equal(s.gold,gold);assert.equal(s.lockedOres[101],true);assert.equal(s.progressionLog.length,1);
 const before=JSON.stringify(s);assert.throws(()=>applyAction(s,{type:'unlockDepth',depth:1,balanceVersion:BALANCE_VERSION},1));assert.throws(()=>applyAction(s,{type:'unlockDepth',depth:2,balanceVersion:'stale'},1));assert.equal(JSON.stringify(s),before);
});
test('insufficient materials, unsupported equipment, fabricated amounts and skipped depths cannot partially charge',()=>{
 const s=createState('gate-guard','Guard',1);const before=JSON.stringify(s);assert.throws(()=>pay(s));assert.equal(JSON.stringify(s),before);
 fund(s);const funded=JSON.stringify(s);assert.throws(()=>applyAction(s,{type:'unlockDepth',depth:4,balanceVersion:BALANCE_VERSION,requirements:[]},1));assert.equal(JSON.stringify(s),funded);
 s.unlockedDepth=50;s.rank=5;s.mine=5;s.mineLevel=10;fund(s);const gated=JSON.stringify(s);assert.equal(unlockQuote(s).compatible,false);assert.throws(()=>pay(s));assert.equal(JSON.stringify(s),gated);
 const item=createToolItem(s,1);s.tools.push(item);applyAction(s,{type:'equip',id:s.miners[0].id,toolId:item.id},1);pay(s);assert.equal(s.unlockedDepth,51);assert.equal(s.rank,6);
});
test('automatic payment is opt-in, pauses on earlier levels, and preserves online/offline batching invariance',()=>{
 const a=createState('auto-depth','Auto',1);a.autoUnlock=true;a.onlineUntil=14400001;
 const m=createMiner('auto-second');a.miners.push(m);applyAction(a,{type:'active',id:m.id},1);
 const b=structuredClone(a);settle(a,86400001);for(let now=30001;now<=86400001;now+=30000)settle(b,now);
 for(const k of ['ores','unlockedDepth','rank','mine','mineLevel','crystals','essences','tools','dropIndex','relicIndex'])assert.deepEqual(a[k],b[k],k);
 assert.ok(a.unlockedDepth>2);for(let i=0;i<a.miners.length;i++)assert.ok(Math.abs(a.miners[i].xp-b.miners[i].xp)<1e-6);
 const s=createState('auto-pause','Pause',1);s.unlockedDepth=6;s.mineLevel=3;s.autoUnlock=true;s.autoAdvance=false;fund(s);settle(s,20001);assert.equal(s.unlockedDepth,6);
});
test('legacy schema 6 preserves earned depths and every owned asset without retrospective material charges',()=>{
 const s=createState('legacy-gates','Legacy',1);s.schema=6;delete s.unlockedDepth;s.rank=7;s.mine=2;s.mineLevel=8;s.explorationXP=levelThreshold(7,6);s.ores={1:900,101:555,2:81};const old=structuredClone(s);
 migrateState(s);assert.equal(s.schema,7);assert.equal(s.unlockedDepth,66);assert.equal(unlockedMineLevel(s,6),10);assert.equal(s.autoUnlock,false);assert.equal(s.mineLevel,8);
 for(const k of ['ores','gold','lumita','miners','tools','mine','mineLevel','rank','explorationXP'])assert.deepEqual(s[k],old[k],k);
 const serialized=JSON.stringify(s);migrateState(s);assert.equal(JSON.stringify(s),serialized);
 const last=structuredClone(old);last.rank=100;last.explorationXP=levelThreshold(100,10);migrateState(last);assert.equal(last.unlockedDepth,1000);assert.equal(last.expeditionComplete,true);assert.equal(last.progressionLog.length,0);
});
test('market-style inventory grants may pay a gate without forging discoveries, and sales warn before spending required materials',()=>{
 const s=createState('bought-gate','Buyer',1);fund(s);assert.equal(s.minedOres[101],undefined);assert.equal(unlockQuote(s).ready,true);
 assert.equal(saleProgressionWarning(s,[{id:101,quantity:14}]),true);assert.equal(saleProgressionWarning(s,[{id:101,quantity:1}]),false);assert.equal(oreSaleQuote(s).progressionWarning,true);
 pay(s);assert.equal(s.minedOres[101],undefined);assert.equal(s.unlockedDepth,2);
});
test('final mine completion consumes its own materials once and leaves all mines accessible',()=>{
 const s=createState('complete-gates','Complete',1);s.unlockedDepth=1000;s.rank=100;s.mine=100;s.mineLevel=10;
 const item=createToolItem(s,19);s.miners[0].tool=19;s.miners[0].toolId=item.id;s.miners[0].toolItem=item;fund(s);const q=unlockQuote(s);assert.equal(q.terminal,true);pay(s);
 assert.equal(s.expeditionComplete,true);assert.equal(s.unlockedDepth,1000);assert.equal(unlockedMineLevel(s,1),10);assert.equal(unlockQuote(s).completed,true);assert.throws(()=>pay(s));
});
