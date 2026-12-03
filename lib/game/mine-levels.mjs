import {MINES} from './catalog.mjs';

export const MINE_LEVELS=Array.from({length:10},(_,i)=>({level:i+1,orePercent:Math.round(10+i*70/9),nextPercent:i<7?0:(i-6)*2}));
export const LEVEL_NAMES=['Entrada','Galeria','Veio','Passagem','Refúgio','Fenda','Salão','Câmara','Santuário','Coração'];
export function levelThreshold(mineId,level=1){
 const mine=MINES[mineId-1];if(!mine||!Number.isInteger(level)||level<1||level>10)return Infinity;
 const end=MINES[mineId]?.xp??mine.xp+(mine.xp-MINES[mineId-2].xp);
 return mine.xp+(end-mine.xp)*(level-1)/10;
}
export function unlockedMineLevel(state,mineId=state.mine){
 if(Number.isInteger(state.unlockedDepth)){const rank=Math.floor((state.unlockedDepth-1)/10)+1;return mineId<rank?10:mineId>rank?0:(state.unlockedDepth-1)%10+1;}
 if(mineId<state.rank)return 10;if(mineId>state.rank)return 0;
 let level=1;while(level<10&&state.explorationXP+1e-7>=levelThreshold(mineId,level+1))level++;return level;
}
export const currentMineLevel=state=>Number.isInteger(state.mineLevel)&&state.mineLevel>=1&&state.mineLevel<=10?state.mineLevel:Math.max(1,unlockedMineLevel(state));
export const atFrontier=state=>state.mine===state.rank&&currentMineLevel(state)===unlockedMineLevel(state);
export function nextDepth(state){
 if(Number.isInteger(state.unlockedDepth)){if(state.expeditionComplete||state.unlockedDepth===1000)return null;const next=state.unlockedDepth+1;return {mine:Math.floor((next-1)/10)+1,level:(next-1)%10+1};}
 const level=unlockedMineLevel(state,state.rank);return level<10?{mine:state.rank,level:level+1,xp:levelThreshold(state.rank,level+1)}:state.rank<100?{mine:state.rank+1,level:1,xp:MINES[state.rank].xp}:null;
}
export function mineAtLevel(mineId,level=1){
 const mine=MINES[mineId-1],spec=MINE_LEVELS[level-1];if(!mine||!spec)return null;
 const next=MINES[mineId],nextPercent=next?spec.nextPercent:0;
 return {...mine,level,levelName:LEVEL_NAMES[level-1],orePercent:spec.orePercent,primaryPercent:spec.orePercent-nextPercent,nextPercent,nextOreId:next?.oreId??null,nextOre:next?.ore??null,
  hardness:Math.round(mine.hardness*(1+(level-1)*.012)*100)/100};
}
export function depositPlan(mineId,level,total){
 const mine=mineAtLevel(mineId,level),ore=Math.round(total*mine.orePercent/100),next=mine.nextPercent?Math.max(1,Math.round(total*mine.nextPercent/100)):0;
 return {ore,primary:ore-Math.min(ore,next),next:Math.min(ore,next),stone:total-ore,total};
}
// A balanced, repeating 100-item sequence provides exact percentages over full
// cycles. Keeping its cursor on the miner makes settlement batching irrelevant.
const mixes=new Map();
export function resourceMix(mineId,level,count,cursor=0){
 const key=mineId+':'+level;let p=mixes.get(key);
 if(!p){const m=mineAtLevel(mineId,level);p={primary:[0],next:[0],stone:[0]};for(let i=0;i<100;i++){const a=Math.floor(i*m.orePercent/100),b=Math.floor((i+1)*m.orePercent/100),kind=a===b?'stone':Math.floor(b*m.nextPercent/m.orePercent)>Math.floor(a*m.nextPercent/m.orePercent)?'next':'primary';for(const k of Object.keys(p))p[k].push(p[k][i]+(k===kind?1:0));}mixes.set(key,p);}
 const cycles=Math.floor(count/100),end=cursor+count%100,result={};
 for(const k of ['primary','next','stone'])result[k]=cycles*p[k][100]+(end<=100?p[k][end]-p[k][cursor]:p[k][100]-p[k][cursor]+p[k][end-100]);
 return {...result,cursor:(cursor+count)%100};
}
