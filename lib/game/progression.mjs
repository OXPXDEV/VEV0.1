import {MINES} from './catalog.mjs';
import {oreMiners,secondsToUnlock,rates} from './engine.mjs';
import {DEPTH_COSTS} from './balance.mjs';
import {unlockQuote} from './resource-progression.mjs';
import {levelThreshold,unlockedMineLevel,atFrontier} from './mine-levels.mjs';

export function mineForecast(state,mineId,level=1){
 const mine=MINES[mineId-1];if(!mine)return null;
 if(!Number.isInteger(level)||level<1||level>10)return null;
 if(Number.isInteger(state.unlockedDepth)){
  const depth=(mineId-1)*10+level,unlocked=depth<=state.unlockedDepth,quote=unlockQuote(state),immediate=depth===state.unlockedDepth+1;
  const compatible=state.miners.some(m=>m.active&&!m.listed&&m.tool!==null&&m.tool>=mine.tool),requirements=depth===1?[]:DEPTH_COSTS[depth-2].requirements.map(r=>({...r,owned:state.ores[r.id]||0}));
  const minutes=unlocked?0:immediate?secondsToUnlock(state,rates(state))/60:Infinity;
  return {unlocked,onlineMinutes:minutes,offlineMinutes:unlocked?0:immediate?secondsToUnlock(state,rates(state,{offline:true}))/60*4:Infinity,paused:!unlocked&&(!immediate||!atFrontier(state)||!oreMiners(state).length),compatible,segmentMinutes:depth===1?0:DEPTH_COSTS[depth-2].targetHours*60,requirements,immediate,canUnlock:immediate&&quote.ready};
 }
 const unlocked=level<=unlockedMineLevel(state,mineId),threshold=levelThreshold(mineId,level),minutes=unlocked?0:Math.max(0,threshold-state.explorationXP);
 const working=oreMiners(state).length>0,frontier=atFrontier(state);
 const compatible=state.miners.some(m=>m.active&&!m.listed&&m.tool!==null&&m.tool>=mine.tool);
 return {unlocked,onlineMinutes:minutes,offlineMinutes:minutes*4,paused:!unlocked&&(!working||!frontier),compatible,
  segmentMinutes:level>1?threshold-levelThreshold(mineId,level-1):mineId===1?0:mine.xp-levelThreshold(mineId-1,10)};
}
export function durationLabel(minutes){
 if(!Number.isFinite(minutes))return 'Sem previsão';
 if(minutes<=0)return 'Liberada';
 const total=Math.max(1,Math.ceil(minutes));if(total<60)return `${total} min`;
 const hours=Math.floor(total/60),rest=total%60;return `${hours}h${rest?` ${rest}min`:''}`;
}
