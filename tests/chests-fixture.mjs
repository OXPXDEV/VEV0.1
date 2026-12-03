// Creates loot only in an explicitly local integration database, never via an API.
import {createState} from '../lib/game/engine.mjs';
import {writeFileSync} from 'node:fs';
const output=process.argv[2];if(!output?.includes('.sites-runtime'))throw Error('Use a local .sites-runtime SQL path.');
const quote=s=>`'${String(s).replaceAll("'","''")}'`;let sql='';
for(const name of ['owner','other','race']){const id=`chest-api-${name}`,s=createState(id,name,Date.now());s.chestLoot.chests=3;s.chestLoot.keys=3;s.miners[0].active=false;s.teamSlots.fill(null);s.onlineUntil=0;
 sql+=`INSERT OR REPLACE INTO players(id,realm,name,state,version) VALUES(${quote(id)},'test',${quote(name)},${quote(JSON.stringify(s))},0);\n`;
}writeFileSync(output,sql);
