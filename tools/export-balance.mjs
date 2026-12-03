import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {DEPTH_COSTS,BALANCE_VERSION,BALANCE_COST_MULTIPLIER} from '../lib/game/balance.mjs';
import {RESOURCES} from '../lib/game/catalog.mjs';

export function writeBalanceExports(report=null,stageMedians=[]){
 report??={version:BALANCE_VERSION,costMultiplier:BALANCE_COST_MULTIPLIER,simulationStatus:'not-run-for-current-costs',profiles:0,completed:0,medianDays:null,
  note:'Pedra e minério custam 10 vezes os valores da versão resources-v1. As durações simuladas da versão anterior não se aplicam a estes custos.'};
 if(report.version!==BALANCE_VERSION)throw Error('Cannot publish a report for a different balance version.');
 fs.mkdirSync('outputs',{recursive:true});
 for(const file of ['outputs/balance-report.json','public/balance-report.json'])fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');
 const levels=['etapa;mina;nivel;bloco;pedra;minerio;quantidade_minerio;mediana_horas_etapa;destino;multiplicador_custo;versao_balanceamento'];
 for(const c of DEPTH_COSTS)levels.push([c.depth,c.mine,c.level,c.block,c.requirements[0].quantity,RESOURCES[c.requirements[1].id-1].ore,c.requirements[1].quantity,stageMedians[c.depth-1]?.toFixed(6)??'',c.depth===1000?'Concluir expedição':`Mina ${Math.floor(c.depth/10)+1} nível ${c.depth%10+1}`,BALANCE_COST_MULTIPLIER,BALANCE_VERSION].join(';'));
 fs.writeFileSync('public/balance-levels.csv','\ufeff'+levels.join('\n')+'\n');
 const blocks=['bloco;primeira_mina;ultima_mina;total_pedra;total_minerios_principais;mediana_horas;p10_horas;p90_horas;multiplicador_custo;versao_balanceamento'];
 for(let block=1;block<=34;block++){
  const costs=DEPTH_COSTS.filter(c=>c.block===block),measured=report.blocks?.find(b=>b.block===block);
  blocks.push([block,costs[0].mine,costs.at(-1).mine,costs.reduce((n,c)=>n+c.requirements[0].quantity,0),costs.reduce((n,c)=>n+c.requirements[1].quantity,0),measured?.medianHours??'',measured?.p10Hours??'',measured?.p90Hours??'',BALANCE_COST_MULTIPLIER,BALANCE_VERSION].join(';'));
 }
 fs.writeFileSync('public/balance-blocks.csv','\ufeff'+blocks.join('\n')+'\n');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)writeBalanceExports();
