import test from 'node:test';
import assert from 'node:assert/strict';
import {TOOLS} from '../lib/game/catalog.mjs';
import {createState,addOre,applyAction,recipeUnlocked,migrateState,settle} from '../lib/game/engine.mjs';

test('forge stays locked even with purchased materials until every recipe material was personally mined',()=>{
 const s=createState('forge-discovery','Forge',1);s.gold=10000;s.rank=100;s.ores={1:100,101:100};
 const before=JSON.stringify(s);assert.equal(recipeUnlocked(s,TOOLS[0]),false);assert.throws(()=>applyAction(s,{type:'craft',tier:0},2),/desconhecida/);assert.equal(JSON.stringify(s),before);
 addOre(s,1,1);assert.equal(recipeUnlocked(s,TOOLS[1]),false);
 addOre(s,101,1);assert.equal(recipeUnlocked(s,TOOLS[1]),true);
 applyAction(s,{type:'craft',tier:1},2);assert.equal(s.tools.at(-1).tier,1);
});

test('first extraction reveals a recipe permanently after selling and spending all its materials',()=>{
 const s=createState('permanent-forge','Forge',1);s.gold=10000;addOre(s,1,8);
 assert.equal(recipeUnlocked(s,TOOLS[0]),true);applyAction(s,{type:'craft',tier:0},2);assert.equal(s.ores[1],0);
 const saved=JSON.parse(JSON.stringify(s));migrateState(saved);assert.equal(recipeUnlocked(saved,TOOLS[0]),true);
 addOre(saved,1,2);applyAction(saved,{type:'sellOre',ore:1,quantity:2},2);assert.equal(recipeUnlocked(saved,TOOLS[0]),true);
});

test('legacy inventory and owned recipes survive the one-time history migration',()=>{
 const s=createState('legacy-forge','Forge',1);delete s.minedOres;s.schema=3;s.ores={3:12,5:0};s.tools=[{id:'old-pick',tier:1}];
 migrateState(s);assert.equal(s.schema,7);assert.ok(s.minedOres[3]&&s.minedOres[1]&&s.minedOres[101]);assert.equal(recipeUnlocked(s,TOOLS[1]),true);
 const saved=JSON.stringify(s);migrateState(s);assert.equal(JSON.stringify(s),saved);
 s.ores[10]=100;s.ores[8]=100;migrateState(s);assert.equal(recipeUnlocked(s,TOOLS[2]),false,'later purchases cannot become mining discoveries');
});

test('online and offline mining reveal recipes, while stone-only workers never discover advanced ore',()=>{
 for(const onlineUntil of[0,600001]){
  const s=createState('mined-discovery','Forge',1);s.autoAdvance=false;s.onlineUntil=onlineUntil;settle(s,600001);
  assert.ok(s.minedOres[1]);assert.ok(s.minedOres[101]);assert.equal(recipeUnlocked(s,TOOLS[0]),true);
 }
 const s=createState('stone-discovery','Forge',1);s.rank=6;s.mine=6;s.autoAdvance=false;s.onlineUntil=3600001;const xp=s.explorationXP;settle(s,3600001);
 assert.ok(s.ores[1]>0);assert.equal(s.ores[6]||0,0);assert.equal(!!s.minedOres[6],false);assert.equal(s.explorationXP,xp);
});
