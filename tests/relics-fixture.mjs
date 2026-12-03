// Generates SQL for an isolated LOCAL database. Never a production grant endpoint.
import {createState,createToolItem,addOre} from '../lib/game/engine.mjs';
import {CRYSTALS,ESSENCES,UNIQUE_PICKAXES} from '../lib/game/relics.mjs';
import {writeFileSync} from 'node:fs';
const output=process.argv[2];if(!output||!output.includes('.sites-runtime'))throw Error('Use a checkout-local .sites-runtime SQL path.');
const quote=s=>`'${String(s).replaceAll("'","''")}'`;
let sql='';
for(const id of ['relic-api-seller','relic-api-buyer']){
 const s=createState(id,id,Date.now());s.gold=100000;s.lumita=10000;s.onlineUntil=0;s.autoAdvance=false;
 for(let ore=1;ore<=100;ore++)addOre(s,ore,10000);
 if(id.endsWith('seller')){
  for(const c of CRYSTALS){s.crystals[c.id]=5;s.foundCrystals[c.id]=true;}
  for(const e of ESSENCES)s.essences[e.id]=10;
  const item=createToolItem(s,0,{uniqueId:UNIQUE_PICKAXES[0].id});item.slots=3;s.tools.push(item);
 }
 sql+=`INSERT OR REPLACE INTO players(id,realm,name,state,version) VALUES(${quote(id)},'test',${quote(id)},${quote(JSON.stringify(s))},0);\n`;
}
writeFileSync(output,sql);
