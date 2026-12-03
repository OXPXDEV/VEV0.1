import test from 'node:test';
import assert from 'node:assert/strict';
import {minerFrame} from '../lib/game/miner-art.mjs';

// Ground-contact landmarks measured from the original PNGs. These remain
// independent of the source windows so reverting registration exposes the jump.
const plantedPoints=[
 [6,[[192,160],[575.5,160],[966.5,160],[1343.5,160]]],
 [18,[[178.5,164],[585.5,164],[941,164],[1331.5,164]]],
 [42,[[204.5,172],[582.5,171],[936,171],[1314.5,172]]],
 [54,[[195.5,166],[596,164],[962.5,165],[1322.5,166]]],
 [59,[[204.5,1002],[579,1000],[960.5,1006],[1333,1002]]],
 [60,[[201.5,160],[582,160],[950.5,165],[1331.5,160]]],
 [67,[[196.5,341],[588,340],[937,342],[1316.5,341]]],
 [72,[[195.5,167],[586.5,167],[924.5,167],[1315.5,167]]],
 [78,[[197.5,171],[585.5,171],[935.5,174],[1312,171]]],
 [84,[[199,171],[588,171],[939,171],[1312.5,171]]],
];

for(const [skin,points] of plantedPoints){
 test(`miner ${skin} stays planted through the full mining cycle in both directions`,()=>{
  const frames=points.map(([x,y],frame)=>{
   const source=minerFrame(skin,frame,1536,1024);
   return {source,x:(x-source.x-source.width/2)/source.height,y:(y-source.y-source.height)/source.height};
  });
  for(const pose of frames){
   assert.ok(Math.abs(pose.source.width-frames[0].source.width)<1e-8,'width must not pulse');
   assert.ok(Math.abs(pose.source.height-frames[0].source.height)<1e-8,'height must not pulse');
   for(const facing of [-1,1]){
    assert.ok(Math.abs((pose.x-frames[0].x)*112*facing)<.01,'body must not jump forward or back');
    assert.ok(Math.abs((pose.y-frames[0].y)*112)<.01,'feet must not jump off the ground');
   }
  }
 });
}
