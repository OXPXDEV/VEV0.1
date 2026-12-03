import test from 'node:test';
import assert from 'node:assert/strict';
import {MINES,RESOURCES} from '../lib/game/catalog.mjs';
import {createState,migrateState,makeSector,settle,applyAction} from '../lib/game/engine.mjs';
import {MINE_LEVELS,mineAtLevel,resourceMix,levelThreshold,unlockedMineLevel,nextDepth} from '../lib/game/mine-levels.mjs';
import {sectorComposition} from '../lib/game/mine-composition.mjs';
import {oreAppearance} from '../lib/game/ore-art.mjs';
import {createMineScene,advanceMineScene} from '../lib/game/mine-scene.mjs';

test('all 100 mines have ten levels with one stable main ore and exact rounded population including next ore',()=>{
 const s=createState('1000-depths','Depths',1);
 for(let mine=1;mine<=100;mine++)for(let level=1;level<=10;level++){
  const m=mineAtLevel(mine,level),stats=sectorComposition(s,mine,4,level).spawned,tiles=makeSector({...s,mine,mineLevel:level,sector:4});
  assert.equal(m.oreId,MINES[mine-1].oreId);assert.equal(stats.ore,Math.round(stats.total*m.orePercent/100));
  assert.equal(stats.stone+stats.primary+stats.next,stats.total);assert.equal(stats.primary+stats.next,stats.ore);
  assert.equal(stats.next,level>=8&&mine<100?Math.max(1,Math.round(stats.total*(level-7)*2/100)):0);
  assert.equal(stats.byOre[m.oreId],stats.primary);
  const allowed=[1,m.oreId,...(m.nextPercent?[m.nextOreId]:[])];assert.ok(tiles.filter(t=>t.oreId).every(t=>allowed.includes(t.oreId)));
  assert.equal(stats.stonePercent+stats.orePercent,100);
 }
 assert.deepEqual(MINE_LEVELS.map(l=>l.orePercent),[10,18,26,33,41,49,57,64,72,80]);
});

test('resource collection matches every configured percentage and is independent of batch size',()=>{
 for(const mine of [1,2,11,37,99,100])for(let level=1;level<=10;level++){
  const m=mineAtLevel(mine,level),full=resourceMix(mine,level,10000,37),chunks={primary:0,next:0,stone:0};let cursor=37;
  for(let i=0;i<1000;i++){const part=resourceMix(mine,level,10,cursor);for(const k of Object.keys(chunks))chunks[k]+=part[k];cursor=part.cursor;}
  for(const k of Object.keys(chunks))assert.equal(chunks[k],full[k]);assert.equal(full.primary,m.primaryPercent*100);assert.equal(full.next,m.nextPercent*100);assert.equal(full.stone,(100-m.orePercent)*100);
 }
});

test('automatic depth changes preserve online and offline resources, XP and drops across long and segmented settlements',()=>{
 const a=createState('depth-clock','Clock',1);a.autoUnlock=true;a.onlineUntil=7200001;const b=structuredClone(a);
 settle(a,86400001);for(let t=15001;t<=86400001;t+=15000)settle(b,t);
 for(const k of ['ores','rank','mine','mineLevel','crystals','essences','tools','dropIndex','relicIndex'])assert.deepEqual(a[k],b[k],k);
 assert.ok(Math.abs(a.explorationXP-b.explorationXP)<1e-6);assert.equal(a.miners[0].xp,b.miners[0].xp);
 assert.ok(a.unlockedDepth>1);assert.equal(a.mineLevel,unlockedMineLevel(a));
});

test('locked depths reject tampering, selecting an old depth pauses discovery, and automatic mode resumes the frontier',()=>{
 const s=createState('depth-guard','Guard',1);migrateState(s);const before=JSON.stringify(s);
 for(const level of [0,2,11,1.5,'1']){assert.throws(()=>applyAction(s,{type:'mine',mine:1,level},1));assert.equal(JSON.stringify(s),before);}
 s.unlockedDepth=10;s.mineLevel=10;applyAction(s,{type:'mine',mine:1,level:4},1);assert.equal(s.autoAdvance,false);
 const xp=s.explorationXP;settle(s,60001);assert.equal(s.explorationXP,xp);assert.equal(s.mineLevel,4);
 applyAction(s,{type:'settings',autoAdvance:true},60001);settle(s,60002);assert.equal(s.mineLevel,10);
});

test('schema 5 saves retain all assets and known mines while receiving their correct internal depth once',()=>{
 const s=createState('old-depth','Old',1);s.schema=5;delete s.mineLevel;s.rank=7;s.mine=7;s.explorationXP=levelThreshold(7,6);s.ores={1:100,101:73,7:29};
 const old=structuredClone(s);migrateState(s);assert.equal(s.schema,7);assert.equal(s.mineLevel,6);assert.equal(unlockedMineLevel(s,6),10);
 for(const k of ['gold','lumita','ores','miners','tools','rank','mine','explorationXP','lockedOres','essences'])assert.deepEqual(s[k],old[k]);
 const saved=JSON.stringify(s);migrateState(s);assert.equal(JSON.stringify(s),saved);
});

test('depth changes rebuild targets without retrospective strikes and use the matching resource art',()=>{
 const s=createState('depth-scene','Scene',1),scene=createMineScene(s,0);s.mineLevel=8;
 assert.deepEqual(advanceMineScene(scene,s,500),[]);assert.equal(scene.mineLevel,8);assert.ok([...scene.tiles.values()].some(t=>t.oreId===MINES[1].oreId));
 for(const resource of RESOURCES){const art=oreAppearance(resource.id);assert.equal(art.name,resource.ore);assert.ok(art.family>=0&&art.family<10);}
 assert.notDeepEqual(oreAppearance(1),oreAppearance(101));assert.notDeepEqual(oreAppearance(101),oreAppearance(2));
 const final=createState('last-depth','Last',1);final.unlockedDepth=1000;final.rank=100;final.mine=100;final.mineLevel=10;final.explorationXP=levelThreshold(100,10);assert.equal(nextDepth(final),null);assert.equal(mineAtLevel(100,10).nextOreId,null);
});
