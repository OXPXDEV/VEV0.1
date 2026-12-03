import fs from 'node:fs';
import {createState} from '../lib/game/engine.mjs';
import {DEPTH_COSTS} from '../lib/game/balance.mjs';
import {levelThreshold} from '../lib/game/mine-levels.mjs';
const path=process.argv[2];if(!path?.includes('.sites-runtime'))throw Error('Local fixture path required.');
const quote=s=>`'${String(s).replaceAll("'","''")}'`;let sql='';
for(const user of ['manual','concurrent','race','automatic','legacy']){
 const id='resource-api-'+user,now=Date.now(),s=createState(id,id,now);s.gold=5000;
 for(const c of DEPTH_COSTS.slice(0,4))for(const r of c.requirements)s.ores[r.id]=(s.ores[r.id]||0)+r.quantity;
 if(user==='automatic'){s.ores={};for(const c of DEPTH_COSTS.slice(0,3))for(const r of c.requirements)s.ores[r.id]=(s.ores[r.id]||0)+r.quantity;}
 if(user==='legacy'){s.schema=6;delete s.unlockedDepth;s.rank=7;s.mine=1;s.mineLevel=8;s.explorationXP=levelThreshold(7,6);s.ores={1:123,101:99};}
 sql+=`INSERT OR REPLACE INTO players(id,realm,name,state,version) VALUES(${quote(id)},'test',${quote(id)},${quote(JSON.stringify(s))},0);\n`;
}
fs.writeFileSync(path,sql);
