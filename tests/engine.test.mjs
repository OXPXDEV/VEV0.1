import test from 'node:test';
import assert from 'node:assert/strict';
import { MINES,TOOLS,RESOURCES,xpThreshold,levelFromXP,XP_CAP } from '../lib/game/catalog.mjs';
import { createState,createMiner,addXP,settle,applyAction,effectiveStats,referenceValue,availableSlots,makeSector,candidates,workingMiners,MINE_WIDTH,MINE_HEIGHT } from '../lib/game/engine.mjs';
const hour=3600000;
test('100 mines have unique ores and recipes use only previously reachable resources',()=>{
 assert.equal(MINES.length,100);assert.equal(new Set(MINES.map(m=>m.ore)).size,100);assert.equal(TOOLS.length,20);
 TOOLS.forEach(t=>t.recipe.forEach(([ore])=>assert.ok((RESOURCES[ore-1].mineId||1)<=Math.max(1,t.tier*5))));
 assert.equal(MINES[99].xp,97200);
});
test('level 20 requires 3780 XP and every level is strictly increasing',()=>{
 assert.equal(xpThreshold(20),3780);for(let l=2;l<=20;l++)assert.ok(xpThreshold(l)>xpThreshold(l-1));
 const m=createMiner('xp');addXP(m,3779);assert.equal(m.level,19);addXP(m,1);assert.equal(m.level,20);addXP(m,9999);assert.equal(m.xp,XP_CAP);assert.equal(m.history.length,19);
 for(const value of Object.values(m.growth))assert.ok(value>=.095-1e-9&&value<=.285+1e-9);
 for(const h of m.history)for(const bonus of Object.values(h.bonuses))assert.ok([.005,.01,.015].includes(bonus));
});
test('level rolls are permanent across reload, segmented XP and transfers',()=>{
 const a=createMiner('permanent'),b=structuredClone(a);addXP(a,3780);for(let n=0;n<3780;n++)addXP(b,1);assert.deepEqual(b.history,a.history);assert.deepEqual(b.growth,a.growth);
 const traded=JSON.parse(JSON.stringify(a));addXP(traded,500);assert.deepEqual(traded,a);
});
test('one long settlement and many heartbeats give identical resources and XP',()=>{
 const a=createState('sessions','A',1);a.onlineUntil=1+10*hour;const b=structuredClone(a);settle(a,1+8*hour);
 for(let n=20000;n<=8*hour;n+=20000)settle(b,1+n);
 assert.equal(a.totalOres,b.totalOres);assert.deepEqual(a.ores,b.ores);assert.equal(a.mine,b.mine);assert.deepEqual(a.miners[0].growth,b.miners[0].growth);assert.equal(a.dropIndex,b.dropIndex);assert.ok(Math.abs(a.miners[0].xp-b.miners[0].xp)<1e-6);
});
test('offline is 25 percent, stops at 24h, and repeated requests never extend the cap',()=>{
 const a=createState('offline','A',0);a.onlineUntil=0;settle(a,24*hour);assert.equal(a.miners[0].xp,360);
 const b=createState('offline','A',0);b.onlineUntil=0;settle(b,48*hour);assert.equal(b.miners[0].xp,360);assert.equal(a.totalOres,b.totalOres);
 const c=createState('offline','A',0);c.onlineUntil=0;for(let i=1;i<=48;i++)settle(c,i*hour);assert.equal(c.miners[0].xp,360);assert.equal(c.totalOres,a.totalOres);
});
test('seven reference days reach level twenty exactly',()=>{
 const s=createState('week','Week',0);for(let d=0;d<7;d++){const start=d*24*hour;s.lastAt=start;s.onlineUntil=start+4*hour;settle(s,start+24*hour);}
 assert.equal(s.miners[0].xp,3780);assert.equal(s.miners[0].level,20);
});
test('reserve, listed and unarmed miners gain no XP; weaker tools recover stone',()=>{
 const s=createState('roles','Roles',0),reserve=createMiner('reserve'),listed=createMiner('listed'),unarmed=createMiner('unarmed');listed.active=true;listed.tool=0;listed.listed=true;unarmed.active=true;
 s.miners.push(reserve,listed,unarmed);s.onlineUntil=hour;settle(s,hour);assert.equal(reserve.xp,0);assert.equal(listed.xp,0);assert.equal(unarmed.xp,0);assert.equal(s.miners[0].xp,60);
 s.mine=6;s.lastAt=hour;s.onlineUntil=2*hour;settle(s,2*hour);assert.equal(s.miners[0].xp,120);assert.equal(s.ores[6]||0,0);
});
test('craft, equipment transfer and retirement conserve resources',()=>{
 const s=createState('management','M',1700000000000);s.ores[1]=50;s.minedOres[1]=true;s.gold=10000;applyAction(s,{type:'craft',tier:0},s.created+1);assert.equal(s.ores[1],42);assert.equal(s.gold,9950);
 const m=createMiner('received-in-chest');s.miners.push(m);assert.equal(s.miners.length,2);applyAction(s,{type:'equip',id:m.id,toolId:s.tools[0].id},s.created+3);assert.equal(m.tool,0);assert.equal(s.tools.length,0);
 const before=s.gold,payout=Math.floor(referenceValue(m)*.2);applyAction(s,{type:'retire',id:m.id},s.created+4);assert.equal(s.gold,before+payout);assert.equal(s.tools.length,1);assert.equal(s.miners.length,1);
 assert.throws(()=>applyAction(s,{type:'retire',id:s.miners[0].id}));assert.throws(()=>applyAction(s,{type:'craft',tier:19}));
});
test('negative quantities and locked mines cannot grant resources',()=>{
 const s=createState('validation','V',1);s.ores[1]=50;s.minedOres[1]=true;const gold=s.gold;for(const quantity of[-10,0,1.5,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>applyAction(s,{type:'sellOre',ore:1,quantity}));assert.equal(s.gold,gold);assert.throws(()=>applyAction(s,{type:'mine',mine:100}));
});
test('rarity and permanent growth compose without multiplying growth repeatedly',()=>{
 const a=createMiner('same',0),b=createMiner('same',5);assert.ok(Math.abs(effectiveStats(b).strength/effectiveStats(a).strength-2.5)<1e-9);addXP(a,3780);const before=JSON.stringify(a.growth);addXP(a,100);assert.equal(JSON.stringify(a.growth),before);
});
test('slots are purchased independently of rank and random sectors stay stable until renewal',()=>{
 const s=createState('world','W',1);s.rank=100;assert.equal(availableSlots(s),2);s.goldSlots=8;s.lumitaSlots=10;assert.equal(availableSlots(s),20);const a=makeSector(s);assert.equal(a.length,MINE_WIDTH*MINE_HEIGHT);assert.deepEqual(a,makeSector(s));s.sector++;assert.notDeepEqual(a,makeSector(s));
});

test('the twentieth slot works and activating a twenty-first miner is rejected',()=>{
 const s=createState('slots','Slots',1);s.rank=100;s.goldSlots=8;s.lumitaSlots=10;
 for(let i=1;i<=20;i++){const m=createMiner(`slot-${i}`);m.tool=0;s.miners.push(m);}
 for(let i=1;i<20;i++)applyAction(s,{type:'active',id:s.miners[i].id},2);
 assert.equal(workingMiners(s).length,20);
 assert.throws(()=>applyAction(s,{type:'active',id:s.miners[20].id},2),/ocupados/);
});
test('retired recruitment cannot mint miners through a stale contract',()=>{
 const now=1700000000000,s=createState('contracts','Contracts',now);s.gold=1000000;const before=structuredClone(s);assert.deepEqual(candidates(s,now),[]);assert.throws(()=>applyAction(s,{type:'hire',id:'old-contract'},now),/desativada/);assert.deepEqual(s,before);
 const listed=createMiner('held');listed.listed=true;s.miners.push(listed);s.miners[0].active=false;assert.throws(()=>applyAction(s,{type:'retire',id:s.miners[0].id},now),/disponível/);
});
test('every generated sector keeps mineable rock until the next sector is generated',()=>{
 for(let i=0;i<200;i++){const s=createState(`sector-${i}`,'World',i+1);s.sector=i;const tiles=makeSector(s);assert.ok(tiles.filter(t=>['ore','rock'].includes(t.kind)).length>=76);}
});

test('random deposits span the mine and former galleries without joining into vein blocks',()=>{
 for(let seed=1;seed<=100;seed++){
  const s=createState(`scattered-${seed}`,'World',seed);s.mine=seed;s.sector=seed%7;
  const tiles=makeSector(s),rocks=tiles.filter(t=>t.kind==='ore'||t.kind==='rock'),occupied=new Set(rocks.map(t=>`${t.x},${t.y}`));
  assert.ok(rocks.some(t=>t.x%8<3||t.y%6<3),'old gallery bands must also receive deposits');
  const regions=new Set(rocks.map(t=>`${Math.floor(t.x/10)},${Math.floor(t.y/7)}`));assert.equal(regions.size,16);
  assert.ok(rocks.some(t=>t.kind==='ore'));assert.ok(rocks.some(t=>t.kind==='rock'));
  for(const t of rocks)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)assert.ok(!occupied.has(`${t.x+dx},${t.y+dy}`),'deposits remain individual');
 }
});

test('all random deposits and twenty starting positions remain accessible from one connected floor',()=>{
 for(let seed=1;seed<=50;seed++){
  const tiles=makeSector(createState('connected','World',seed)),byKey=new Map(tiles.map(t=>[`${t.x},${t.y}`,t])),queue=[byKey.get('1,1')],seen=new Set(['1,1']);
  for(let i=0;i<queue.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const key=`${queue[i].x+dx},${queue[i].y+dy}`,t=byKey.get(key);
   if(t?.kind==='floor'&&!seen.has(key)){seen.add(key);queue.push(t);}
  }
  assert.equal(seen.size,tiles.filter(t=>t.kind==='floor').length);
  for(const t of tiles.filter(t=>t.kind==='ore'||t.kind==='rock'))assert.ok(seen.has(`${t.x-1},${t.y}`)&&seen.has(`${t.x},${t.y-1}`),'original sprite can face and strike every deposit');
  for(let i=0;i<20;i++)assert.ok(seen.has(`${4+i%5*8},${2+Math.floor(i/5)*6}`));
 }
});
