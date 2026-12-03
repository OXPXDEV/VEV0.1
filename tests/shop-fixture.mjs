import {createState} from '../lib/game/engine.mjs';
import {writeFileSync} from 'node:fs';
const output=process.argv[2];if(!output?.includes('.sites-runtime'))throw Error('Local fixture SQL only.');const quote=s=>`'${String(s).replaceAll("'","''")}'`;let sql='';
for(const name of ['owner','buyer','race-a','race-b','reseller','collector','suspended']){const id=name==='owner'?'admin-api-owner':`shop-api-${name}`,s=createState(id,name,Date.now());s.miners[0].active=false;s.teamSlots.fill(null);s.onlineUntil=0;s.gold=s.lumita=100000;sql+=`INSERT OR REPLACE INTO players(id,realm,name,state,version) VALUES(${quote(id)},'test',${quote(name)},${quote(JSON.stringify(s))},0);\n`;}writeFileSync(output,sql);
