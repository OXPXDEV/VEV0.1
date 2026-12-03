import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,createMiner,makeSector,settle} from '../lib/game/engine.mjs';
import {createMineScene,advanceMineScene,rockIsSolid} from '../lib/game/mine-scene.mjs';
import {mineDimensions,purchaseExpansion,expansionQuote,DEFAULT_MINE_EXPANSION,validateExpansionSettings} from '../lib/game/mine-expansion.mjs';
import {countDeposits} from '../lib/game/mine-composition.mjs';
const settings={...DEFAULT_MINE_EXPANSION,price:25},buy=(s,c=settings)=>purchaseExpansion(s,c,{key:crypto.randomUUID(),level:mineDimensions(s).level,price:c.price,version:c.version},2000);
test('four additive expansions permanently double both axes and quadruple the real tile count in all mines',()=>{
 const s=createState('expand','Teste',1000);assert.deepEqual(mineDimensions(s),{width:40,height:28,percent:0,level:0});
 for(let n=1;n<=4;n++){buy(s);const d=mineDimensions(s);assert.equal(d.width,40+n*10);assert.equal(d.height,28+n*7);assert.equal(makeSector(s).length,d.width*d.height);}
 assert.equal(s.lumita,900);assert.equal(makeSector(s).length,4480);
 const loaded=JSON.parse(JSON.stringify(s));for(const mine of [1,2,50,100]){loaded.mine=mine;assert.equal(makeSector(loaded).length,4480);}
 const before=structuredClone(s);assert.throws(()=>buy(s),/quatro/);assert.deepEqual(s,before);
});
test('changing price/size only affects future purchases and stale offers cannot charge',()=>{
 const s=createState('config','Config',1000);buy(s);const next={...settings,percent:50,price:100,version:1};
 assert.equal(expansionQuote(s,next).current.width,50);assert.equal(expansionQuote(s,next).next.width,70);
 const before=structuredClone(s);assert.throws(()=>purchaseExpansion(s,next,{version:0,level:1,price:25},2000),/mudou/);assert.deepEqual(s,before);buy(s,next);assert.equal(mineDimensions(s).width,70);assert.equal(s.lumita,875);
 for(const changes of [{percent:0},{percent:101},{price:-1},{percent:1.5},{price:Infinity},{active:'yes'}])assert.throws(()=>validateExpansionSettings({...settings,...changes}));
});
test('expanded terrain remains reachable for all twenty miners and preserves actual ore composition',()=>{
 const s=createState('twenty-expanded','Teste',1000);s.goldSlots=8;s.lumitaSlots=10;for(let i=1;i<20;i++){const m=createMiner(`expanded-${i}`);m.active=true;m.tool=0;s.miners.push(m);s.teamSlots[i]=m.id;}
 const original=countDeposits(makeSector(s)).spawned.total;for(let i=0;i<4;i++)buy(s);
 const scene=createMineScene(s,0),claims=new Set();assert.equal(scene.actors.size,20);assert.equal(scene.tiles.size,4480);assert.ok(scene.rockCount>original*3);
 for(const a of scene.actors.values()){assert.ok(a.target);assert.ok(!claims.has(a.target));claims.add(a.target);assert.equal(rockIsSolid(scene,a.x,a.y),false);}
 const counts=countDeposits(scene.tiles.values()).spawned;assert.ok(Math.abs(counts.orePercent-10)<1);assert.equal(counts.total,scene.rockCount);
 const base=createState('resize-live','Teste',1000),live=createMineScene(base,0);buy(base);advanceMineScene(live,base,100);assert.equal(live.tiles.size,1750);
});
test('expansion preserves balances, tools, XP and production cadence apart from its Lumita price',()=>{
 const normal=createState('same-mining','Teste',1000),expanded=structuredClone(normal);buy(expanded);normal.onlineUntil=expanded.onlineUntil=601000;settle(normal,601000,{rareDrops:false});settle(expanded,601000,{rareDrops:false});
 assert.deepEqual(normal.ores,expanded.ores);assert.equal(normal.miners[0].xp,expanded.miners[0].xp);assert.equal(normal.gold,expanded.gold);assert.equal(expanded.lumita,normal.lumita-25);
});
