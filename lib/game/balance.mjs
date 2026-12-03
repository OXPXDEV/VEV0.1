import {MINES,TOOLS} from './catalog.mjs';
import {BLOCK_FACTORS,FIRST_MINE_FACTORS} from './balance-calibration.mjs';
export const BALANCE_VERSION='resources-v2';
export const BALANCE_COST_MULTIPLIER=10;
export const LEVEL_TIME_WEIGHTS=[4,5,6,7,8,10,12,14,16,18];
// Timing weights from resources-v1 are calibration references. Live forecasts
// use the current material costs, stocks and mining rates instead.
export function blockHours(block){return block===34?(12+33*1220/539)/3:12+(block-1)*1220/539;}
export function stageTargetHours(depth){const mine=Math.floor((depth-1)/10)+1,level=(depth-1)%10,block=Math.ceil(mine/3);return blockHours(block)*(block===34?1:[3,4,5][(mine-1)%3]/12)*LEVEL_TIME_WEIGHTS[level]/100;}
export const DEPTH_COSTS=Array.from({length:1000},(_,index)=>{
 const depth=index+1,mine=MINES[Math.floor(index/10)],level=index%10+1,block=Math.ceil(mine.id/3),orePercent=Math.round(10+(level-1)*70/9),nextPercent=mine.id<100&&level>=8?(level-7)*2:0;
 const workers=Math.min(10,3+Math.floor((mine.id-1)/3)),seconds=Math.max(1.2,mine.hardness*(1+(level-1)*.012)/(TOOLS[mine.tool].power*1.15)*2.2/1.15),units=stageTargetHours(depth)*3600*workers*1.25/seconds*BLOCK_FACTORS[block-1];
 const rounded=n=>Math.max(1,Math.round(n*(FIRST_MINE_FACTORS[mine.id-1]??1)/5)*5)*BALANCE_COST_MULTIPLIER;
 return {depth,mine:mine.id,level,block,targetHours:stageTargetHours(depth),requirements:[{id:1,quantity:rounded(units*(100-orePercent)/100*.55)},{id:mine.oreId,quantity:rounded(units*(orePercent-nextPercent)/100)}]};
});
export const depthPosition=depth=>({mine:Math.floor((depth-1)/10)+1,level:(depth-1)%10+1});
export const progressionNeeds=state=>state.expeditionComplete?[]:DEPTH_COSTS[(state.unlockedDepth||1)-1].requirements;
