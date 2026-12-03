import {getLocale} from '../i18n/locale.mjs';
import {boostType} from './boosts.mjs';
import {RESOURCES,TOOLS,RARITIES,PASSIVES} from './catalog.mjs';
import {ownedTools} from './engine.mjs';
import {CRYSTALS,ESSENCES,toolStackKey,toolDefinition} from './relics.mjs';
import {CHEST_ITEMS,chestStock} from './chests.mjs';

export function stackLabel(quantity){
 const n=Math.max(0,Math.floor(quantity));
 if(getLocale()!=='pt-BR')return new Intl.NumberFormat(getLocale(),{notation:'compact',maximumFractionDigits:1}).format(n);
 for(const [value,suffix] of [[1e12,'tri'],[1e9,'bi'],[1e6,'mi'],[1e3,'k']])if(n>=value)return `${(Math.floor(n/value*10)/10).toLocaleString(getLocale(),{maximumFractionDigits:1})}${suffix}`;
 return String(n);
}
const fold=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

// This is a view of owned items. Stacking never merges or replaces item IDs.
export function inventorySlots(state,category,search=''){
 let slots=[];
 if(category==='boosts')slots=Object.values(state.boostItems||{}).filter(c=>c.quantity>0).map(card=>({key:`boost-${card.id}`,kind:'boost',name:card.name,quantity:card.quantity,card,rarity:2,color:boostType(card.type).color,search:`${card.name} ${boostType(card.type).name} bônus boost`}));
 if(category==='chests')slots=CHEST_ITEMS.map(item=>({key:item.id,kind:item.kind,name:item.name,quantity:chestStock(state,item.kind,item.id),itemId:item.id,family:item.family,chest:item,rarity:item.rarity,color:item.color,search:`${item.name} abrir baú recompensa ${item.family==='ore'?'materiais minérios':'minerador'}`})).filter(item=>item.quantity>0);
 if(category==='ores')slots=Object.entries(state.ores).filter(([,n])=>n>0).map(([id,n])=>{
  const ore=RESOURCES[Number(id)-1];return {key:`ore-${id}`,kind:'ore',name:ore.ore,quantity:n,ore,locked:!!state.lockedOres?.[id],rarity:0,color:'#639aab',search:`${ore.ore} ${ore.name}`};
 });
 if(category==='miners')slots=state.miners.map(miner=>({key:miner.id,kind:'miner',name:miner.name,quantity:1,miner,rarity:miner.rarity,color:RARITIES[miner.rarity].color,search:`${miner.name} ${RARITIES[miner.rarity].name} ${PASSIVES[miner.passive].name}`}));
 if(category==='crystals'||category==='essences'){
  const catalog=category==='crystals'?CRYSTALS:ESSENCES,stock=state[category]||{},kind=category==='crystals'?'crystal':'essence';
  slots=catalog.filter(t=>(stock[t.id]||0)>0).map(t=>({key:`${kind}-${t.id}`,kind,name:t.name,quantity:stock[t.id],relic:t,rarity:t.rarity,color:t.color,search:`${t.name} ${'passive'in t?t.passive:''} ${RARITIES[t.rarity].name}`}));
 }
 if(category==='tools'){
  const groups=new Map();
  for(const item of ownedTools(state)){
   // Equipped tools remain separate so their owners are never hidden in a stack.
   const definition=toolDefinition(item),key=item.equippedBy?`equipped-${item.id}`:`tools-${toolStackKey(item)}`,rarity=item.uniqueId?4:Math.min(5,Math.floor(item.tier/4));
   if(!groups.has(key))groups.set(key,{key,kind:'tool',name:definition.name,quantity:0,tier:item.tier,items:[],rarity,color:item.uniqueId?definition.color:RARITIES[rarity].color,search:`${definition.name} ${item.holderName||'livre'} ${item.uniqueId?'única':''}`});
   const stack=groups.get(key);stack.items.push(item);stack.quantity++;
  }
  slots=[...groups.values()].sort((a,b)=>a.tier-b.tier||Number(!!a.items[0].equippedBy)-Number(!!b.items[0].equippedBy));
 }
 const query=fold(search.trim());
 return query?slots.filter(slot=>fold(slot.search).includes(query)):slots;
}
