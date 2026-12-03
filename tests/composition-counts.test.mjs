import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,makeSector} from '../lib/game/engine.mjs';
import {countDeposits,sectorComposition} from '../lib/game/mine-composition.mjs';
import {createMineScene,advanceMineScene} from '../lib/game/mine-scene.mjs';

test('displayed counts and percentages come from generated blocks at all 100 mine levels',()=>{
 const s=createState('counted','Mine',1);
 for(let mine=1;mine<=100;mine++){
  const tiles=makeSector({...s,mine}),stats=sectorComposition(s,mine),ore=tiles.filter(t=>t.kind==='ore').length,stone=tiles.filter(t=>t.kind==='rock').length;
  assert.equal(stats.spawned.ore,ore);assert.equal(stats.spawned.stone,stone);assert.equal(stats.spawned.total,ore+stone);
  assert.equal(stats.spawned.orePercent,Math.round(ore/(ore+stone)*1000)/10);assert.equal(stats.spawned.orePercent+stats.spawned.stonePercent,100);
 }
});

test('initial population stays fixed while exact remaining rock counts update on each break',()=>{
 const s=createState('remaining','Mine',1),scene=createMineScene(s,0),before=countDeposits(scene.tiles.values(),scene.removed);
 let events=[];for(let t=50;t<15000&&!events.length;t+=50)events=advanceMineScene(scene,s,t);
 assert.ok(events.length);const after=countDeposits(scene.tiles.values(),scene.removed),kind=scene.tiles.get(events[0].rock).kind==='ore'?'ore':'stone';
 assert.deepEqual(after.spawned,before.spawned);assert.equal(after.remaining.total,before.remaining.total-1);assert.equal(after.remaining[kind],before.remaining[kind]-1);
 const empty=countDeposits(scene.tiles.values(),new Set([...scene.tiles.keys()]));assert.equal(empty.remaining.total,0);assert.equal(empty.remaining.orePercent,0);assert.equal(empty.remaining.stonePercent,0);
});
