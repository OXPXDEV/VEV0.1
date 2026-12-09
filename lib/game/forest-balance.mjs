import {BLOCK_FACTORS,FIRST_MINE_FACTORS} from './balance-calibration.mjs';
import {stageTargetHours,BALANCE_COST_MULTIPLIER} from './balance.mjs';
import {FORESTS,TREES,DEFAULT_FOREST_SETTINGS,treeDefinition,axeDefinition,forestPosition} from './forest-catalog.mjs';
export const forestTreeHP=(forest,level,tree,settings=DEFAULT_FOREST_SETTINGS)=>FORESTS[forest-1].hardness*(1+(level-1)*.012)*treeDefinition(tree,settings).resistance;
// Same time references and tenfold resource-gate multiplier as the live mines.
// Costs use forest rates (cutting + both walks + storage queue), never ore counts.
export function forestReference(depth,settings=DEFAULT_FOREST_SETTINGS){const {forest,level}=forestPosition(depth),n=Math.min(10,3+Math.floor((forest-1)/3)),axe=axeDefinition(FORESTS[forest-1].axe,settings),prob=settings.rarityWeights.map(x=>x/100),hit=settings.hitSeconds/Math.sqrt(1.15),damage=axe.power*1.15;
 const travel=30/(settings.walkSpeed*Math.sqrt(1.15)),deposit=Math.max(.5,settings.depositSeconds/1.25),queue=Math.max(0,(n-4)*deposit/8),cycles=TREES.slice((forest-1)*6,forest*6).map(t=>({id:t.id,seconds:Math.ceil(forestTreeHP(forest,level,t.id,settings)/damage)*hit+travel+deposit+queue+settings.fallSeconds+settings.pickupSeconds,quantity:Math.max(1,Math.floor(treeDefinition(t.id,settings).yield*1.25))})),cycle=cycles.reduce((sum,x,i)=>sum+x.seconds*prob[i],0);
 return {forest,level,workers:n,seconds:cycle,woods:cycles.slice(0,2).map((x,i)=>({id:x.id,perSecond:n*prob[i]*x.quantity/cycle})),xpPerMinute:1+.05*(n-1)};
}
export function forestStage(depth,settings=DEFAULT_FOREST_SETTINGS){if(depth>=1000)return null;const override=settings.stages?.[depth],ref=forestReference(depth,settings),seconds=stageTargetHours(depth)*BALANCE_COST_MULTIPLIER*(FIRST_MINE_FACTORS[ref.forest-1]??1)*BLOCK_FACTORS[Math.ceil(ref.forest/3)-1]*3600*settings.progressionMultiplier;return {depth,target:forestPosition(depth+1),seconds,reference:ref,xp:override?.xp??Math.max(1,Math.round(seconds/60*ref.xpPerMinute)),woods:override?.woods??ref.woods.map(x=>[x.id,Math.max(1,Math.round(x.perSecond*seconds/5)*5)])};}
