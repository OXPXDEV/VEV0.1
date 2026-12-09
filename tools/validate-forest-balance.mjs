import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {createState} from '../lib/game/engine.mjs';
import {ensureForest,forestMap,applyForestAction,grantForestItem,settleForest} from '../lib/game/forest.mjs';
import {FORESTS,DEFAULT_FOREST_SETTINGS} from '../lib/game/forest-catalog.mjs';
import {forestStage,forestReference,forestTreeHP} from '../lib/game/forest-balance.mjs';
import {XP_CAP} from '../lib/game/catalog.mjs';
const start=1000000,full=process.argv.includes('--full'),report=process.argv.includes('--report'),rows=[];
function simulate(forest,level,seed){const s=createState(`forest-balance-${seed}`,'Reference',start),f=ensureForest(s,start),depth=(forest-1)*10+level,ref=forestReference(depth),workers=ref.workers;s.onlineUntil=start+864000000;applyForestAction(s,{type:'forest.starter'},start);f.forest=forest;f.level=level;f.unlockedDepth=depth;f.tutorial='done';f.goldSlots=8;f.lumitaSlots=10;const map=forestMap(f);map.level=level;for(const n of map.nodes)n.hp=n.maxHP=forestTreeHP(forest,level,n.wood);grantForestItem(s,'lumberjack',0,workers,{seed:'reference',now:start});grantForestItem(s,'axe',`axe-${FORESTS[forest-1].axe}`,workers,{now:start});
 for(let i=0;i<workers;i++){const m=f.workers[i];m.base={strength:1.15,agility:1.15,luck:0,efficiency:1.25};m.growth={strength:0,agility:0,luck:0,efficiency:0};m.passive=5;m.level=20;m.xp=XP_CAP;applyForestAction(s,{type:'forest.assign',slot:i,id:m.id},start);applyForestAction(s,{type:'forest.equip',id:m.id,axeId:f.axes.find(a=>a.tier===FORESTS[forest-1].axe).id},start);}
 // Warm up paths and regrowth. Only measure completed deposits afterwards.
 settleForest(s,start+600000);const stock=structuredClone(f.wood);settleForest(s,start+4200000);return ref.woods.map(x=>({id:x.id,predicted:x.perSecond,actual:((f.wood[x.id]||0)-(stock[x.id]||0))/3600}));
}
for(let depth=1;depth<1000;depth++){const q=forestStage(depth);assert.ok(q.xp>0&&q.woods.every(([id,n])=>Number.isSafeInteger(n)&&n>0));}
const forests=full?Array.from({length:100},(_,i)=>i+1):[1,2,3,4,5,6,25,50,75,98,99,100];
for(const forest of forests)for(const level of [1,10]){if(forest===100&&level===10)continue;const samples=[simulate(forest,level,1),simulate(forest,level,2)],rates=samples[0].map((r,i)=>({...r,actual:(r.actual+samples[1][i].actual)/2})),ratios=rates.map(r=>r.actual/r.predicted);assert.ok(ratios.every(r=>r>.8&&r<1.2),`Forest ${forest}/${level}: ${ratios}`);rows.push({forest,level,rates,ratios});if(level===10||forest===100)console.log(`Forest ${forest}: reference deposits validated`);}
const result={version:'forest-v1',stagesChecked:999,sampledStages:rows.length,reference:'Current mine stageTargetHours × BALANCE_COST_MULTIPLIER × calibrated block/first-mine factors; forest cut/walk/queue/deposit rates',maxRatio:Math.max(...rows.flatMap(r=>r.ratios)),minRatio:Math.min(...rows.flatMap(r=>r.ratios)),rows};
if(report)writeFileSync('public/forest-balance-report.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({stages:result.stagesChecked,samples:rows.length,ratioRange:[result.minRatio,result.maxRatio]}));
