import test from 'node:test';
import assert from 'node:assert/strict';
import {relicRegion} from '../lib/game/atlas-regions.mjs';
// Measured opaque bounds in the source PNG: the unique rows are not 181px tall.
test('each unique pickaxe includes its top and handle and excludes the neighbouring row',()=>{
 for(let index=0;index<12;index++){
  const r=relicRegion('unique',index),top=index<6?1058:1240,bottom=index<6?1224:1431;
  assert.ok(r.y<=top,`pickaxe ${index}: top at ${top} clipped by ${r.y}`);
  assert.ok(r.y+r.height>bottom,`pickaxe ${index}: handle at ${bottom} clipped`);
  if(index<6)assert.ok(r.y+r.height<=1240,`pickaxe ${index} includes next-row art`);
 }
});
