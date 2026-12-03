import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, createMiner, settle, SECTOR_BLOCKS } from '../lib/game/engine.mjs';
import { createMineScene, advanceMineScene, rockIsSolid, miningFacing } from '../lib/game/mine-scene.mjs';

function fixture(count=1) {
  const state=createState('scene-tests','Scene',1);
  state.autoAdvance=false;state.rank=count>1?100:1;
  state.goldSlots=8;state.lumitaSlots=10;
  for(let i=1;i<count;i++){
    const m=createMiner(`scene-worker-${i}`);m.active=true;m.tool=0;state.miners.push(m);state.teamSlots[i]=m.id;
  }
  return state;
}

test('every worker claims a different reachable rock and faces it from an adjacent tile',()=>{
  const s=fixture(20),scene=createMineScene(s,0),claims=new Set();
  assert.equal(scene.actors.size,20);
  for(const a of scene.actors.values()){
    assert.ok(a.target);assert.ok(!claims.has(a.target));claims.add(a.target);
    const rock=scene.tiles.get(a.target);
    assert.ok(['rock','ore'].includes(rock.kind));
    assert.equal(Math.abs(a.x-rock.x)+Math.abs(a.y-rock.y),1);
    assert.equal(rockIsSolid(scene,a.x,a.y),false);
  }
});

test('large mines distribute all twenty workers and offer reachable faces across seeds and mine levels',()=>{
 for(let seed=1;seed<=40;seed++){
  const s=fixture(20);s.created=seed;s.mine=seed%100+1;
  for(const m of s.miners)m.tool=19;
  const scene=createMineScene(s,0),stands=new Set(),fronts=new Set();
  assert.equal(scene.tiles.size,1120);assert.equal(scene.actors.size,20);
  for(const a of scene.actors.values()){
   assert.ok(a.target);stands.add(`${a.x},${a.y}`);
   fronts.add(`${Math.floor(a.x/8)},${Math.floor(a.y/6)}`);
  }
  assert.equal(stands.size,20);assert.ok(fronts.size>=15);
 }
});

test('every impact faces the vein from a direction supported by the original sprite',()=>{
 assert.deepEqual([[1,0],[0,1],[-1,0],[0,-1]].map(([x,y])=>miningFacing(x,y)),['se','sw','nw','ne']);
 const s=fixture(20),scene=createMineScene(s,0),facings=new Set();
 for(let t=25;t<=60000;t+=25){const sector=scene.sector;for(const e of advanceMineScene(scene,s,t)){
  const a=scene.actors.get(e.minerId);
  facings.add(miningFacing(e.x-e.fromX,e.y-e.fromY));
  if(scene.sector!==sector)continue;
  assert.equal(a.facing,miningFacing(e.x-e.fromX,e.y-e.fromY));
  assert.ok(a.pose>=.5&&a.pose<.57);facings.add(a.facing);
  if(e.broken){assert.deepEqual(a.hitTarget,{x:e.x,y:e.y});assert.ok(a.recoveryUntil>t);}
 }}
 assert.deepEqual([...facings].sort(),['se','sw']);
});

test('terrain renews only after every stone was struck and removed, with twenty workers restored',()=>{
 let s=fixture(20);s.onlineUntil=1_000_000;
 const scene=createMineScene(s,0),initial=scene.sector;let previous=0,renewals=0;
 for(let t=50;t<=180000;t+=50){
  if(t%20000===0){s=structuredClone(s);settle(s,t+1);}
  const before=scene.removed.size,total=scene.rockCount;
  const events=advanceMineScene(scene,s,t);
  if(scene.sector!==initial+renewals){
   assert.equal(before+events.filter(e=>e.broken).length,total);
   renewals++;assert.equal(scene.actors.size,20);
   for(const a of scene.actors.values())assert.ok(a.target);
  }
  assert.ok(scene.breaks>=previous);previous=scene.breaks;
 }
 assert.ok(renewals>0);
});

test('cracks and disappearance belong to the struck rock, never to a prefix of unrelated tiles',()=>{
  const state=fixture(),scene=createMineScene(state,0);let hit=false,broken=false;
  for(let t=50;t<=15000;t+=50){
    const before=new Set(scene.removed);
    for(const e of advanceMineScene(scene,state,t)){
      hit=true;assert.equal(Math.abs(e.fromX-e.x)+Math.abs(e.fromY-e.y),1);
      assert.equal(scene.tiles.get(e.rock).damage>0,true);
      if(e.broken){broken=true;assert.equal(scene.removed.has(e.rock),true);}
    }
    for(const rock of scene.removed)if(!before.has(rock))assert.ok(scene.events.some(e=>e.rock===rock&&e.broken&&e.at===t));
  }
  assert.ok(hit);assert.ok(broken);assert.equal(scene.impacts,scene.breaks);
});

test('walking never emits a hit and all path steps stay on open floor',()=>{
  const state=fixture(20),scene=createMineScene(state,0);let walked=false;
  for(let t=50;t<=20000;t+=50){
    const moving=new Set([...scene.actors.values()].filter(a=>a.path.length).map(a=>a.id));
    const events=advanceMineScene(scene,state,t);
    for(const e of events)assert.ok(!moving.has(e.minerId));
    for(const a of scene.actors.values())if(a.path.length){
      walked=true;for(const point of a.path)assert.equal(rockIsSolid(scene,point.x,point.y),false);
    }
  }
  assert.ok(walked);
});

test('ordinary server synchronization preserves the claimed rock and does not delete a remote tile',()=>{
  const state=fixture(),scene=createMineScene(state,0);
  for(let t=50;t<=250;t+=50)advanceMineScene(scene,state,t);
  const a=[...scene.actors.values()][0],target=a.target,removed=[...scene.removed];
  const next=structuredClone(state);next.blocks=140;next.sector=2;next.lastAt=20001;next.miners[0].minedBlocks=140;
  const events=advanceMineScene(scene,next,300);
  assert.equal(events.length,0);assert.equal([...scene.actors.values()][0].target,target);
  assert.deepEqual([...scene.removed],removed);
});

test('offline catch-up and mine changes rebase without retrospective impact bursts',()=>{
  const state=fixture(),scene=createMineScene(state,0);advanceMineScene(scene,state,50);
  const offline=structuredClone(state);offline.blocks=200;offline.sector=Math.floor(200/SECTOR_BLOCKS);offline.miners[0].minedBlocks=200;
  assert.deepEqual(advanceMineScene(scene,offline,60000),[]);
  assert.equal(scene.sector,offline.sector);assert.equal(scene.events.length,0);
  const next=structuredClone(offline);next.mine=2;
  assert.deepEqual(advanceMineScene(scene,next,60050),[]);assert.equal(scene.mine,2);
});

test('authoritative work counters survive save/load and keep the visual work budget stable',()=>{
  let state=fixture();state.onlineUntil=600000;const scene=createMineScene(state,0);
  for(let t=50;t<=60000;t+=50){
    if(t%20000===0){state=structuredClone(state);settle(state,t+1);}
    advanceMineScene(scene,state,t);
  }
  assert.ok(state.miners[0].minedBlocks>0);
  const actor=scene.actors.get(state.miners[0].id);
  assert.ok(actor.appliedWork<=actor.entitlement+1e-6);
  assert.ok(scene.breaks>0);
  assert.equal(JSON.parse(JSON.stringify(state)).miners[0].minedBlocks,state.miners[0].minedBlocks);
});
