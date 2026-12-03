import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,createMiner,applyAction,settle,rates} from '../lib/game/engine.mjs';
import {grantBoost,activateBoost,boostPercent,validateBoost} from '../lib/game/boosts.mjs';
import {createMineScene,advanceMineScene} from '../lib/game/mine-scene.mjs';
import {ESSENCES,rollRelicDrop} from '../lib/game/relics.mjs';
import {inventorySlots} from '../lib/game/inventory.mjs';
const start=1000;
function fixture(){const s=createState('boost-test','Teste',start);s.onlineUntil=10000000;s.autoAdvance=false;const m=createMiner('second-worker');s.miners.push(m);applyAction(s,{type:'assign',id:m.id,slot:1},start);return s;}
const card=(type,percent=100,minutes=1)=>({id:`test-${type}`,name:`Carta de ${type}`,type,percent,minutes});
test('boost definitions validate percentages and time, and grant genuine inventory stacks',()=>{
 const s=fixture();grantBoost(s,card('xp',1.1),3);grantBoost(s,card('xp',1.1),2);assert.equal(inventorySlots(s,'boosts')[0].quantity,5);
 for(const changes of [{type:'gold'},{percent:Infinity},{percent:0},{percent:1001},{percent:1.111},{minutes:0},{minutes:1.5},{minutes:10081}])assert.throws(()=>validateBoost({...card('xp'),...changes}));
});
test('XP card boosts only the selected equipped miner, consumes once and rejects reserve/max/overlap',()=>{
 const s=fixture(),[a,b]=s.miners;grantBoost(s,card('xp'),3);activateBoost(s,{key:'activation-one',boostId:'test-xp',minerId:a.id},start);
 const before=structuredClone(s);assert.throws(()=>activateBoost(s,{boostId:'test-xp',minerId:a.id},start),/ativo/);assert.deepEqual(s,before);
 settle(s,start+120000,{rareDrops:false});assert.equal(a.xp,3);assert.equal(b.xp,2);assert.equal(s.boostItems['test-xp'].quantity,2);
 b.active=false;assert.throws(()=>activateBoost(s,{boostId:'test-xp',minerId:b.id},start+120000),/equipado/);a.level=20;assert.throws(()=>activateBoost(s,{boostId:'test-xp',minerId:a.id},start+120000),/máximo/);
});
test('server bonuses apply at their actual start/end; offline uses real duration at 25% with exact history',()=>{
 const online=fixture(),offline=fixture();for(const s of [online,offline])s.serverBoosts=[{...card('xp'),start:start+60000,end:start+180000,minerId:null}];offline.onlineUntil=start;
 settle(online,start+240000,{rareDrops:false});settle(offline,start+240000,{rareDrops:false});
 assert.equal(online.miners[0].xp,6);assert.equal(offline.miners[0].xp,1.5);
 const chunks=fixture();chunks.serverBoosts=structuredClone(online.serverBoosts);for(let t=1000;t<=240000;t+=1000)settle(chunks,start+t,{rareDrops:false});assert.equal(chunks.miners[0].xp,online.miners[0].xp);
});
test('resource boosts affect the whole team, stack additively with server, speed changes no production rates',()=>{
 const s=fixture(),base=rates(s,{at:start});grantBoost(s,card('drops',50),1);activateBoost(s,{boostId:'test-drops'},start);s.serverBoosts=[{...card('drops',25),start,end:start+60000}];
 assert.equal(boostPercent(s,'drops',start),75);rates(s,{at:start}).forEach((w,i)=>assert.equal(w.yield,base[i].yield*1.75));
 const normal=rates(s,{at:start});grantBoost(s,card('speed',100),1);activateBoost(s,{boostId:'test-speed'},start);assert.deepEqual(rates(s,{at:start}),normal);
 const once=structuredClone(s),chunks=structuredClone(s);settle(once,start+180000,{rareDrops:false});for(let t=1000;t<=180000;t+=1000)settle(chunks,start+t,{rareDrops:false});assert.deepEqual(chunks.ores,once.ores);
});
test('luck improves valuable mine drops while preserving no-boost rolls',()=>{
 const s=fixture(),counts={base:0,boost:0},rarity={base:[],boost:[]};
 for(let i=0;i<30000;i++)for(const key of ['base','boost'])for(const d of rollRelicDrop(s,i,{luck:key==='base'?1:3})){counts[key]++;if(d.kind==='essence')rarity[key].push(ESSENCES.find(e=>e.id===d.id).rarity);}
 assert.ok(counts.boost>counts.base*2);assert.ok(rarity.boost.reduce((a,b)=>a+b,0)/rarity.boost.length>rarity.base.reduce((a,b)=>a+b,0)/rarity.base.length);
});
test('movement boost doubles a miner’s actual path displacement and expires on wall time',()=>{
 const base=fixture(),boosted=structuredClone(base);grantBoost(boosted,card('speed'),1);activateBoost(boosted,{boostId:'test-speed'},start);
 const scenes=[createMineScene(base,0),createMineScene(boosted,0)],actors=scenes.map(scene=>scene.actors.values().next().value),initial=actors.map(a=>({x:a.x,y:a.y}));
 actors.forEach(a=>{a.path=[{x:a.x+1,y:a.y}];});advanceMineScene(scenes[0],base,100);advanceMineScene(scenes[1],boosted,100);
 const distance=actors.map((a,i)=>Math.hypot(a.x-initial[i].x,a.y-initial[i].y));assert.ok(Math.abs(distance[1]-2*distance[0])<1e-9);assert.equal(boostPercent(boosted,'speed',start+60000),0);
});
test('Drops doubles rare resource quantities without duplicating picaretas or first-discovery flags',()=>{
 const base=fixture(),boosted=structuredClone(base);base.onlineUntil=boosted.onlineUntil=start;boosted.serverBoosts=[{...card('drops',100,1440),start,end:start+86400000}];
 settle(base,start+86400000);settle(boosted,start+86400000);
 for(const id of Object.keys(base.essences))assert.equal(boosted.essences[id],base.essences[id]*2);
 for(const id of Object.keys(base.crystals))assert.equal(boosted.crystals[id],base.crystals[id]*2);
 assert.equal(boosted.tools.length,base.tools.length);assert.deepEqual(boosted.foundCrystals,base.foundCrystals);assert.ok(Object.keys(base.essences).length>0);
});
