import {MINES} from './catalog.mjs';
import {BALANCE_VERSION,DEPTH_COSTS,depthPosition} from './balance.mjs';
import {levelThreshold} from './mine-levels.mjs';

export function ensureResourceProgression(s){
 if(s.schema>=7&&Number.isInteger(s.unlockedDepth)&&s.unlockedDepth>=1&&s.unlockedDepth<=1000){s.autoUnlock??=false;s.balanceVersion=BALANCE_VERSION;return;}
 let level=1;while(level<10&&s.explorationXP+1e-7>=levelThreshold(s.rank,level+1))level++;
 s.unlockedDepth=(s.rank-1)*10+level;s.autoUnlock=false;s.balanceVersion=BALANCE_VERSION;s.expeditionComplete=s.unlockedDepth===1000;if(s.expeditionComplete)s.completedAt=s.lastAt;s.progressionLog=[];
}
export function unlockQuote(s){
 const stage=DEPTH_COSTS[(s.unlockedDepth||1)-1],terminal=stage.depth===1000,target=terminal?depthPosition(1000):depthPosition(stage.depth+1);
 const requirements=stage.requirements.map(r=>({...r,owned:s.ores[r.id]||0,missing:Math.max(0,r.quantity-(s.ores[r.id]||0))}));
 const affordable=requirements.every(r=>!r.missing),compatible=s.miners.some(m=>m.active&&!m.listed&&m.tool!==null&&m.tool>=MINES[target.mine-1].tool);
 return {stageDepth:stage.depth,targetDepth:terminal?null:stage.depth+1,...target,terminal,balanceVersion:BALANCE_VERSION,requirements,affordable,compatible,ready:!s.expeditionComplete&&affordable&&compatible,completed:!!s.expeditionComplete,
  percent:s.expeditionComplete?100:Math.floor(Math.min(...requirements.map(r=>Math.min(1,r.owned/r.quantity)))*100),reason:s.expeditionComplete?'Expedição concluída.':!compatible?'Equipe a picareta compatível com o próximo nível.':!affordable?'Colete os materiais que faltam.':null};
}
export function payDepth(s,{depth,balanceVersion},at=Date.now()){
 const q=unlockQuote(s);
 if(balanceVersion!==BALANCE_VERSION)throw Error('O balanceamento mudou. Atualize os custos antes de confirmar.');
 if(depth!==q.stageDepth||q.completed)throw Error('Esta etapa já foi liberada. Atualize a expedição.');
 if(!q.ready)throw Error(q.reason);
 for(const r of q.requirements)s.ores[r.id]-=r.quantity;
 if(q.terminal){s.expeditionComplete=true;s.completedAt=at;}
 else {s.unlockedDepth=q.targetDepth;s.rank=q.mine;if(s.autoAdvance){s.mine=q.mine;s.mineLevel=q.level;}}
 const event={depth:q.stageDepth,mine:q.mine,level:q.level,terminal:q.terminal,at,requirements:q.requirements.map(({id,quantity})=>({id,quantity})),balanceVersion:BALANCE_VERSION};
 s.progressionLog=[event,...(s.progressionLog||[])].slice(0,30);return event;
}
export function saleProgressionWarning(s,items){
 if(s.expeditionComplete)return false;const q=unlockQuote(s);
 return items.some(item=>q.requirements.some(r=>r.id===item.id&&Math.max(0,(s.ores[item.id]||0)-item.quantity)<r.quantity));
}
