import {writeBalanceExports} from './export-balance.mjs';
import {referenceProfile,runReferenceBlock} from './balance-reference.mjs';
import {blockHours,BALANCE_VERSION,BALANCE_COST_MULTIPLIER} from '../lib/game/balance.mjs';
import {createMiner,applyAction} from '../lib/game/engine.mjs';
const count=Number(process.argv[2]||500),samples=[],blocks=Array.from({length:34},()=>[]),stages=Array.from({length:1000},()=>[]),firstMines=[[],[],[]];
const quantile=(a,p)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))];
for(let profile=0;profile<count;profile++){
 const seed=1000+profile;
 const p=referenceProfile(seed);for(let block=1;block<=34;block++)runReferenceBlock(p,block);
 const days=(p.now-p.start)/86400000;samples.push({seed,days,effectiveHours:p.blockStart,gold:p.s.gold,miners:p.s.miners.length,completed:p.s.expeditionComplete});
 p.blockHours.forEach((value,i)=>blocks[i].push(value));p.stageHours.forEach((value,i)=>stages[i].push(value-(p.stageHours[i-1]||0)));
 firstMines.forEach((values,i)=>values.push(p.stageHours[i*10+9]-(p.stageHours[i*10-1]||0)));
 if(profile%25===24)console.log(JSON.stringify({completed:profile+1,of:count,medianDays:quantile(samples.map(s=>s.days),.5)}));
}
const report={version:BALANCE_VERSION,profiles:count,reference:'4h online + 20h offline at 25%; automatic material payment; common/uncommon recruitment; no rare drops, market, daily grants or Lumita',completed:samples.filter(s=>s.completed).length,
 medianDays:quantile(samples.map(s=>s.days),.5),p10Days:quantile(samples.map(s=>s.days),.1),p90Days:quantile(samples.map(s=>s.days),.9),medianEffectiveHours:quantile(samples.map(s=>s.effectiveHours),.5),
 simulationStatus:'completed',costMultiplier:BALANCE_COST_MULTIPLIER,timingTargetsApply:BALANCE_COST_MULTIPLIER===1,referenceTargetsVersion:'resources-v1',profileSeedStart:1000,firstMines:firstMines.map((values,i)=>({mine:i+1,targetHours:i+3,medianHours:quantile(values,.5),error:Math.abs(quantile(values,.5)/(i+3)-1)})),
 blocks:blocks.map((values,i)=>({block:i+1,firstMine:i*3+1,lastMine:Math.min(100,i*3+3),targetHours:blockHours(i+1),p10Hours:quantile(values,.1),medianHours:quantile(values,.5),p90Hours:quantile(values,.9),error:Math.abs(quantile(values,.5)/blockHours(i+1)-1)})),supplemental:[]};
for(const scenario of [{name:'2h online / 22h offline',onlineHours:2,visitHours:24,count:10},{name:'2h online / visitas a cada 48h, limite offline 24h',onlineHours:2,visitHours:48,count:10},{name:'20 mineradores raros / 4h online',onlineHours:4,visitHours:24,count:10,strong:true}]){
 const days=[];for(let seed=0;seed<scenario.count;seed++){
  const p=referenceProfile(seed+10000,scenario);
  if(scenario.strong){p.s.goldSlots=8;p.s.lumitaSlots=10;for(let n=1;n<20;n++){const m=createMiner('strong-'+seed+'-'+n,2);p.s.miners.push(m);applyAction(p.s,{type:'assign',id:m.id,slot:n},p.now);}}
  for(let b=1;b<=34;b++)runReferenceBlock(p,b);days.push((p.now-p.start)/86400000);
 }
 report.supplemental.push({scenario:scenario.name,profiles:scenario.count,medianDays:quantile(days,.5),completed:days.length});
}
writeBalanceExports(report,stages.map(values=>quantile(values,.5)));
console.log(JSON.stringify({profiles:count,completed:report.completed,medianDays:report.medianDays,p10Days:report.p10Days,p90Days:report.p90Days,firstBlockHours:report.blocks[0].medianHours,firstMines:report.firstMines,failedBlocks:report.blocks.filter(b=>b.error>.10),supplemental:report.supplemental},null,2));
if(report.completed!==count||(report.timingTargetsApply&&(report.blocks.some(b=>b.error>.10)||report.firstMines.some(m=>m.error>.10)||Math.abs(report.medianDays/180-1)>.10)))process.exitCode=1;
