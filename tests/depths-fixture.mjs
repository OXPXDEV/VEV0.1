import {createState,createToolItem} from '../lib/game/engine.mjs';
import {levelThreshold} from '../lib/game/mine-levels.mjs';
import {writeFileSync} from 'node:fs';
const output=process.argv[2];if(!output?.includes('.sites-runtime'))throw Error('Use a checkout-local fixture SQL file.');
const quote=s=>`'${String(s).replaceAll("'","''")}'`;let sql='';
for(const suffix of ['player','legacy']){
 const id=`depth-api-${suffix}`,now=Date.now(),s=createState(id,id,now-3600000);s.unlockedDepth=47;s.rank=5;s.mine=1;s.mineLevel=8;s.autoAdvance=false;s.explorationXP=levelThreshold(5,7);s.onlineUntil=now+60000;s.gold=10000;
 const item=createToolItem(s,1);s.miners[0].tool=1;s.miners[0].toolId=item.id;s.miners[0].toolItem=item;
 if(suffix==='legacy'){s.schema=5;delete s.mineLevel;s.mine=5;s.lastAt=now;s.ores={1:100,101:73};}
 sql+=`INSERT OR REPLACE INTO players(id,realm,name,state,version) VALUES(${quote(id)},'test',${quote(id)},${quote(JSON.stringify(s))},0);\n`;
}
writeFileSync(output,sql);
