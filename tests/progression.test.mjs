import test from 'node:test';
import assert from 'node:assert/strict';
import {MINES,RESOURCES,TOOLS} from '../lib/game/catalog.mjs';
import {createState,createMiner,makeSector,settle,applyAction} from '../lib/game/engine.mjs';
import {MINE_LEVELS,mineAtLevel} from '../lib/game/mine-levels.mjs';
import {mineForecast,durationLabel} from '../lib/game/progression.mjs';
import {inventorySlots} from '../lib/game/inventory.mjs';

test('100 distinct mines each have ten concentrations from 10% to 80%',()=>{
 const first=MINES.slice(0,10);assert.deepEqual(MINE_LEVELS.map(m=>m.orePercent),[10,18,26,33,41,49,57,64,72,80]);
 assert.equal(new Set(first.map(m=>m.oreId)).size,10);assert.ok(first.every(m=>m.oreId!==1));
 assert.equal(RESOURCES[0].ore,'Pedra');assert.equal(RESOURCES[100].ore,'Bauxita');assert.equal(MINES.length,100);
 for(const m of first)assert.equal(RESOURCES[m.oreId-1].mineId,m.id);
});

test('every initial sector has the displayed composition rounded to one individual rock',()=>{
 for(let seed=1;seed<=20;seed++)for(let id=1;id<=10;id++){
  const s=createState('composition','World',seed);s.mine=id;s.sector=seed;
  const deposits=makeSector(s).filter(t=>t.kind==='rock'||t.kind==='ore'),ores=deposits.filter(t=>t.kind==='ore'),mine=MINES[id-1];
  assert.equal(ores.length,Math.round(deposits.length*mine.orePercent/100));
  assert.ok(ores.every(t=>t.oreId===mine.oreId));assert.ok(deposits.filter(t=>t.kind==='rock').every(t=>t.oreId===1));
  assert.ok(ores.length<deposits.length/5);
 }
});

test('initial loot grants only the current ore and stone at its concentration, independent of heartbeat frequency',()=>{
 for(let id=1;id<=10;id++){
  const a=createState(`loot-${id}`,'Loot',1);a.mine=id;a.rank=100;a.autoAdvance=false;a.onlineUntil=1e9;
  a.miners[0].tool=19;a.miners[0].level=20;a.miners[0].xp=3780;
  const b=structuredClone(a);settle(a,3600001);for(let now=20001;now<=3600001;now+=20000)settle(b,now);
  assert.deepEqual(b.ores,a.ores);assert.equal(b.miners[0].compositionCarry,a.miners[0].compositionCarry);
  const ore=MINES[id-1].oreId;assert.ok(Object.keys(a.ores).every(k=>Number(k)===1||Number(k)===ore));
  assert.equal((a.ores[ore]||0)+(a.ores[1]||0),a.totalOres);
  assert.ok(Math.abs(a.ores[ore]-a.totalOres*MINES[id-1].orePercent/100)<1);
 }
});

test('material forecasts distinguish the next payable level, future levels and paused farming',()=>{
 const s=createState('forecast','Forecast',1),f=mineForecast(s,1,2);assert.equal(f.immediate,true);assert.ok(f.onlineMinutes>0);assert.ok(f.offlineMinutes>=f.onlineMinutes*3.99);assert.equal(f.requirements.length,2);
 assert.equal(mineForecast(s,2).onlineMinutes,Infinity);assert.equal(mineForecast(s,2).immediate,false);
 s.unlockedDepth=10;s.mineLevel=4;assert.equal(mineForecast(s,2).paused,true);s.mineLevel=10;assert.equal(mineForecast(s,2).paused,false);
 for(const m of s.miners)m.tool=null;assert.equal(mineForecast(s,2).paused,true);
 assert.equal(mineForecast(s,101),null);assert.equal(durationLabel(Infinity),'Sem previsão');assert.equal(durationLabel(0),'Liberada');assert.equal(durationLabel(90),'1h 30min');
});

test('saved stone and new Bauxite keep separate stacks, selling prices and forge materials',()=>{
 const s=createState('resources','Bag',1);s.ores={1:20,101:30};s.minedOres[1]=true;
 const slots=inventorySlots(s,'ores');assert.deepEqual(slots.map(t=>[t.name,t.quantity]),[['Pedra',20],['Bauxita',30]]);
 const before=s.gold;applyAction(s,{type:'sellOre',ore:101,quantity:2},2);assert.equal(s.gold,before+RESOURCES[100].price*2);assert.equal(s.ores[1],20);
 applyAction(s,{type:'craft',tier:0},2);assert.equal(s.ores[1],20-TOOLS[0].recipe[0][1]);assert.equal(s.ores[101],28);
});

test('manually revisiting a lower mine keeps its ore available instead of snapping back on synchronization',()=>{
 const s=createState('revisit','Miner',1);s.rank=5;s.mine=5;s.explorationXP=60;
 applyAction(s,{type:'mine',mine:1},1);assert.equal(s.autoAdvance,false);
 settle(s,60001);assert.equal(s.mine,1);assert.equal(s.explorationXP,60);assert.ok(s.ores[101]>0);
 assert.equal(mineForecast(s,6).paused,true);
});
