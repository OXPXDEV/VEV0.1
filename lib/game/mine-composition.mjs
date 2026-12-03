import {makeSector} from './engine.mjs';
import {currentMineLevel} from './mine-levels.mjs';
const percentage=(n,total)=>total?Math.round(n/total*1000)/10:0;
export function countDeposits(tiles,removed=new Set()){
 const empty=()=>({ore:0,primary:0,next:0,stone:0,total:0,byOre:{}});
 const spawned=empty(),remaining=empty();
 const add=(counts,tile,kind)=>{counts[kind]++;counts.total++;counts.byOre[tile.oreId]=(counts.byOre[tile.oreId]||0)+1;if(kind==='ore')counts[tile.deposit==='next'?'next':'primary']++;};
 for(const tile of tiles){if(!['ore','rock'].includes(tile.kind))continue;
  const kind=tile.kind==='ore'?'ore':'stone';add(spawned,tile,kind);
  if(!removed.has(tile.key||`${tile.x},${tile.y}`))add(remaining,tile,kind);
 }
 for(const counts of[spawned,remaining]){counts.orePercent=percentage(counts.ore,counts.total);counts.stonePercent=counts.total?Math.round((100-counts.orePercent)*10)/10:0;counts.primaryPercent=percentage(counts.primary,counts.total);counts.nextPercent=percentage(counts.next,counts.total);}
 return {spawned,remaining};
}
export function sectorComposition(state,mine=state.mine,sector=state.sector,level=currentMineLevel(state)){return {mine,level,sector,...countDeposits(makeSector({...state,mine,sector,mineLevel:level}))};}
