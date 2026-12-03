import {createState} from '../lib/game/engine.mjs';
import {writeFileSync} from 'node:fs';
const file=process.argv[2];if(!file?.includes('.sites-runtime'))throw Error('Use local fixture SQL only.');const q=s=>`'${String(s).replaceAll("'","''")}'`;let sql='';
for(const name of ['owner','buyer','other']){const id=name==='owner'?'admin-api-owner':`pass-api-${name}`,s=createState(id,name,Date.now());s.miners[0].active=false;s.teamSlots.fill(null);s.onlineUntil=0;s.gold=s.lumita=10000;s.ores[1]=100000;s.minedOres[1]=true;sql+=`INSERT OR REPLACE INTO players(id,realm,name,state,version) VALUES(${q(id)},'test',${q(name)},${q(JSON.stringify(s))},0);\n`;}
writeFileSync(file,sql);
