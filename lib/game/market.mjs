import {exclusivePickaxe} from './exclusives.mjs';
import {TOOLS} from './catalog.mjs';
import {ownedTools} from './engine.mjs';
import {toolStackKey,toolDefinition,normalizeTool,uniqueDefinition,ESSENCES} from './relics.mjs';
export const MARKET_CATEGORIES=[{id:'wood',label:'Madeiras'},{id:'lumberjack',label:'Lenhadores'},{id:'axe',label:'Machados'},{id:'forestMaterial',label:'Materiais florestais'},{id:'forestChest',label:'Baús da Floresta'},{id:'fish',label:'Peixes'},{id:'fisher',label:'Pescadores'},{id:'rod',label:'Varas'},{id:'fishingMaterial',label:'Materiais de pesca'},{id:'fishingChest',label:'Baús de Pesca'},{id:'ore',label:'Minérios'},{id:'miner',label:'Mineradores'},{id:'tool',label:'Picaretas'},{id:'crystal',label:'Cristais'},{id:'essence',label:'Essências'},{id:'chest',label:'Baús'},{id:'chestKey',label:'Chaves'}];
export const MARKET_CURRENCIES=[{id:'gold',label:'Ouro'},{id:'lumita',label:'Lumita'}];
export function toolStock(state){
 const stock=new Map();for(const item of state.tools){const key=toolStackKey(item);if(!stock.has(key))stock.set(key,{tier:item.tier,toolId:item.id,item,name:toolDefinition(item).name,quantity:0});stock.get(key).quantity++;}
 return [...stock.values()].sort((a,b)=>a.tier-b.tier);
}
export function reserveMarketTools(state,tier,quantity,toolId){
 if(!Number.isInteger(tier)||!TOOLS[tier]||!Number.isSafeInteger(quantity)||quantity<1||quantity>1000)throw new Error('Picareta ou quantidade inválida.');
 const representative=toolId?state.tools.find(t=>t.id===toolId&&t.tier===tier):null;
 if(toolId&&!representative)throw new Error('Picareta indisponível.');
 const tools=state.tools.filter(item=>item.tier===tier&&(representative?toolStackKey(item)===toolStackKey(representative):!item.uniqueId)).slice(0,quantity);
 if(tools.length!==quantity)throw new Error('Picaretas livres insuficientes. Retire as ferramentas equipadas antes de anunciar.');
 const ids=new Set(tools.map(item=>item.id));if(ids.size!==quantity)throw new Error('Itens duplicados. Atualize o inventário.');
 state.tools=state.tools.filter(item=>!ids.has(item.id));
 return{tier,tools:structuredClone(tools)};
}
export function receiveMarketTools(state,item,quantity){
 const tools=item?.tools;
 if(!Array.isArray(tools)||tools.length!==quantity||quantity<1||quantity>1000||!TOOLS[item.tier]||tools.some(tool=>tool.tier!==item.tier||typeof tool.id!=='string'))throw new Error('Lote de picaretas inválido.');
 const ids=new Set(tools.map(tool=>tool.id)),owned=new Set(ownedTools(state).map(tool=>tool.id));
 if(ids.size!==quantity||tools.some(tool=>owned.has(tool.id)))throw new Error('Uma picareta deste lote já está no inventário.');
 for(const tool of tools){if(tool.exclusiveId&&!exclusivePickaxe(tool.exclusiveId))throw Error('Picareta exclusiva inválida.');if(tool.uniqueId&&uniqueDefinition(tool.uniqueId)?.tier!==tool.tier)throw new Error('Picareta única inválida.');if(tool.slots!==undefined&&(!Number.isInteger(tool.slots)||tool.slots<1||tool.slots>3))throw new Error('Slots inválidos.');if(tool.enchantments?.some(e=>!ESSENCES.some(x=>x.id===e.essence)||!Number.isInteger(e.slot)||e.slot<0||e.slot>=tool.slots))throw new Error('Encantamento inválido.');}
 state.tools.push(...tools.map(tool=>normalizeTool(structuredClone(tool))));
}
