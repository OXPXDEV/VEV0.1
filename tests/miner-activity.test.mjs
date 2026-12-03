import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,createMiner} from '../lib/game/engine.mjs';
import {createMineScene,advanceMineScene} from '../lib/game/mine-scene.mjs';

test('all three equipped miners keep working when only one pickaxe can extract the advanced ore',()=>{
 const s=createState('idle-repro','Idle',1);s.goldSlots=1;s.rank=6;s.mine=6;s.autoAdvance=false;s.miners[0].tool=1;
 for(let i=1;i<3;i++){const m=createMiner(`idle-repro-${i}`);m.active=true;m.tool=0;s.miners.push(m);s.teamSlots[i]=m.id;}
 const scene=createMineScene(s,0),active=new Set();
 for(let t=50;t<=30000;t+=50)for(const e of advanceMineScene(scene,s,t))active.add(e.minerId);
 assert.equal(active.size,3,'two miners remain completely still instead of mining available stone');
});

test('a miner keeps preparing the swing while work accumulates instead of freezing between rocks',()=>{
 const s=createState('windup-repro','Swing',1),scene=createMineScene(s,0);
 advanceMineScene(scene,s,100);const actor=[...scene.actors.values()][0],pose=actor.pose;
 advanceMineScene(scene,s,200);assert.ok(actor.pose>pose,'mining pose remains frozen at zero');
});

test('twenty equipped miners with mixed pickaxes all find targets and complete mining strikes',()=>{
 const s=createState('mixed-twenty','Mine',1);s.rank=10;s.mine=10;s.autoAdvance=false;s.goldSlots=8;s.lumitaSlots=10;s.miners[0].tool=1;
 for(let i=1;i<20;i++){const m=createMiner(`mixed-twenty-${i}`);m.active=true;m.tool=i%4===0?1:0;s.miners.push(m);s.teamSlots[i]=m.id;}
 const scene=createMineScene(s,0),active=new Set();assert.equal(scene.actors.size,20);
 for(const a of scene.actors.values())assert.ok(a.working&&a.target);
 for(let t=50;t<=40000;t+=50)for(const e of advanceMineScene(scene,s,t))active.add(e.minerId);
 assert.equal(active.size,20);
});
