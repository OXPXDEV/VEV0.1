// SQL for an isolated local Worker/D1 only. There is no grant API in production.
import {createState} from '../lib/game/engine.mjs';
import {writeFileSync} from 'node:fs';
const output=process.argv[2];if(!output?.includes('.sites-runtime'))throw Error('Use a local .sites-runtime SQL path.');
const quote=s=>`'${String(s).replaceAll("'","''")}'`;let sql='';
for(const name of ['seller','buyer-a','buyer-b','race']){const id=`chest-market-${name}`,s=createState(id,name,Date.now());s.chestLoot.chests=s.chestLoot.keys=name==='race'?1:20;s.gold=s.lumita=10000;s.miners[0].active=false;s.teamSlots.fill(null);s.onlineUntil=0;
 sql+=`INSERT OR REPLACE INTO players(id,realm,name,state,version) VALUES(${quote(id)},'test',${quote(name)},${quote(JSON.stringify(s))},0);\n`;
}writeFileSync(output,sql);
