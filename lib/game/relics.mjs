import {getLocale} from '../i18n/locale.mjs';
import {exclusivePickaxe} from './exclusives.mjs';
import {TOOLS,MINES,RESOURCES,RARITIES,hash,random,GOLD_LIMIT} from './catalog.mjs';

export const CRYSTAL_CHANCE=.0004,ESSENCE_CHANCE=.12,PICKAXE_DROP_CHANCE=.0005,RELIC_INTERVAL=60;
export const CRYSTALS=[
 ['brasa','Cristal da Brasa','#ef8164','Brasa','strength'],['geada','Cristal da Geada','#8be0f2','Geada','frozen'],
 ['astro','Cristal Astral','#b599f2','Astro','crystal'],['raiz','Cristal da Raiz','#93d68c','Raiz','stone'],
 ['aurora','Cristal da Aurora','#edd587','Aurora','yield'],['abismo','Cristal do Abismo','#8c94e4','Abismo','deep'],
 ['tempestade','Cristal da Tempestade','#edba70','Tempestade','speed'],['sonho','Cristal do Sonho','#eda6ca','Sonho','xp'],
 ['mare','Cristal da Maré','#7bd4c3','Maré','essence'],['magma','Cristal do Magma','#f49a5d','Magma','volcanic'],
 ['lua','Cristal Lunar','#cbd9e9','Lua','offline'],['primordial','Cristal Primordial','#e2cefa','Origem','gem'],
].map(([id,name,color,short,trait],index)=>({id,name,color,short,trait,index,rarity:5,chance:CRYSTAL_CHANCE/12,epithet:['da Brasa','da Geada','Astral','da Raiz','da Aurora','do Abismo','da Tempestade','do Sonho','da Maré','do Magma','Lunar','Primordial'][index]}));

const ESSENCE_NAMES=[
 ['firmeza','Essência da Firmeza','strength','Força de mineração'],['ritmo','Essência do Ritmo','speed','Velocidade de mineração'],
 ['colheita','Essência da Colheita','yield','Rendimento de materiais'],['pedreira','Essência da Pedreira','stone','Rendimento de Pedra'],
 ['raizes','Essência das Raízes','shallow','Força nas minas 1–25'],['prisma','Essência do Prisma','crystal','Força nos biomas cristalino e astral'],
 ['vigilia','Essência da Vigília','offline','Rendimento offline'],['aprendiz','Essência do Aprendiz','xp','XP do portador'],
 ['fortuna','Essência da Fortuna','luck','Rendimento pela sorte'],['prospeccao','Essência da Prospecção','gem','Chance de encontrar cristais'],
 ['alquimia','Essência da Alquimia','essence','Chance de encontrar essências'],['galeria','Essência da Galeria','earth','Força nos primeiros três biomas'],
 ['profundeza','Essência da Profundeza','deep','Força nas minas 51–100'],['inverno','Essência do Inverno','frozen','Força no bioma glacial'],
 ['vulcao','Essência do Vulcão','volcanic','Força no bioma vulcânico'],['mentoria','Essência da Mentoria','mentor','XP do portador e da equipe'],
 ['precisao','Essência da Precisão','precision','Força e velocidade'],['harmonia','Essência da Harmonia','harmony','Rendimento e XP'],
 ['lideranca','Essência da Liderança','leader','Aura de força para a equipe'],['cadencia','Essência da Cadência','cadence','Velocidade com três ou mais mineradores'],
 ['potencia','Essência da Potência','potency','Força e rendimento'],['abundancia','Essência da Abundância','abundance','Chance de cristais e essências'],
 ['cronista','Essência do Cronista','time','Rendimento offline e XP'],['origem','Essência da Origem','origin','Força, velocidade e rendimento'],
];
const SUCCESS=[.55,.65,.75,.85,.93,1],BONUSES=[.02,.035,.05,.075,.10,.15];
export const ESSENCES=ESSENCE_NAMES.map(([id,name,effect,passive],index)=>{const rarity=Math.floor(index/4);return{id,name,effect,passive,index,rarity,chance:SUCCESS[rarity],bonus:BONUSES[rarity],color:RARITIES[rarity].color};});
const VARIANTS=['Centelha','Vigia','Eco','Juramento','Despertar','Guardião','Caminhante','Oráculo','Soberano','Eclipse','Relíquia','Eternidade'];
const BASE_TIERS=[0,1,3,5,7,9,11,13,15,17,18,19];
export const UNIQUE_PICKAXES=CRYSTALS.flatMap(c=>VARIANTS.map((name,index)=>{
 const tier=BASE_TIERS[index],base=TOOLS[tier];return{id:`${c.id}-${index}`,name:`Picareta ${name} ${c.epithet}`,crystal:c.id,crystalIndex:c.index,variant:index,tier,
  power:Math.round(base.power*1.15*100)/100,cost:Math.max(250,Math.round(base.cost*3)),recipe:base.recipe.map(([id,n])=>[id,n*2]),crystals:1,trait:c.trait,bonus:.04+index*.004,rarity:4,color:c.color};
}));
const uniques=new Map(UNIQUE_PICKAXES.map(t=>[t.id,t]));
export const uniqueDefinition=id=>uniques.get(id);
export const traitDescription=effect=>ESSENCES.find(e=>e.effect===effect)?.passive||effect;
export function essenceDescription(e){
 const pct=n=>(n*100).toLocaleString(getLocale(),{maximumFractionDigits:2})+'%';
 if(e.effect==='mentor')return `XP do portador +${pct(e.bonus)} e aura de XP da equipe +${pct(e.bonus/3)}. Auras usam o maior bônus.`;
 if(e.effect==='time')return `Rendimento offline +${pct(e.bonus)} e XP do portador +${pct(e.bonus/2)}.`;
 if(e.effect==='precision')return `Força +${pct(e.bonus/2)} e velocidade +${pct(e.bonus/2)}.`;
 if(e.effect==='harmony')return `Rendimento +${pct(e.bonus/2)} e XP +${pct(e.bonus/2)}.`;
 if(e.effect==='potency')return `Força +${pct(e.bonus/2)} e rendimento +${pct(e.bonus/2)}.`;
 if(e.effect==='origin')return `Força, velocidade e rendimento: +${pct(e.bonus/3)} em cada atributo.`;
 if(e.effect==='leader')return `Aura de força da equipe +${pct(e.bonus)}. Auras usam o maior bônus.`;
 return `${e.passive}: +${pct(e.bonus)}.`;
}
export const toolDefinition=item=>{const base=item?.uniqueId?uniques.get(item.uniqueId)||TOOLS[item.tier]:TOOLS[item?.tier??0],e=exclusivePickaxe(item?.exclusiveId);return e?{...base,name:e.name,power:Math.round(base.power*1.05*100)/100,color:e.color,exclusivePassive:e}:base;};
export function normalizeTool(item){
 if(!item)return item;
 if(!Number.isInteger(item.slots)||item.slots<1||item.slots>3){const roll=random(`${item.id}:enchantment-slots`)();item.slots=roll<.65?1:roll<.9?2:3;}
 if(!Array.isArray(item.enchantments))item.enchantments=[];
 return item;
}
export function equippedTool(miner){return miner.tool===null?null:miner.toolItem&&miner.toolItem.id===miner.toolId&&miner.toolItem.tier===miner.tool?miner.toolItem:normalizeTool({id:miner.toolId||`initial-${miner.id}`,tier:miner.tool});}
export function toolStackKey(item){return `${item.tier}:${item.uniqueId||'base'}${item.exclusiveId?':'+item.exclusiveId:''}:${item.slots||1}:${JSON.stringify(item.enchantments||[])}`;}
export const uniqueUnlocked=(s,t)=>!!t&&!!s.foundCrystals?.[t.crystal]&&t.recipe.every(([id])=>s.minedOres?.[id]);
export const uniqueAffordable=(s,t)=>s.gold>=t.cost&&(s.crystals?.[t.crystal]||0)>=t.crystals&&t.recipe.every(([id,n])=>(s.ores[id]||0)>=n);
export const enchantCost=(item,essence)=>50*(item.tier+1)*(essence.rarity+1);

export function toolBonuses(item,{mine=1,offline=false,count=1}={}){
 const result={strength:0,speed:0,yield:0,stone:0,xp:0,gem:0,essence:0,aura:0,teamXP:0};
 const biome=MINES[mine-1].biome;
 const apply=(effect,p)=>{
  if(effect==='strength')result.strength+=p;
  if(effect==='speed')result.speed+=p;
  if(effect==='yield'||effect==='luck')result.yield+=p;
  if(effect==='stone')result.stone+=p;
  if(effect==='xp')result.xp+=p;
  if(effect==='gem')result.gem+=p;
  if(effect==='essence')result.essence+=p;
  if(effect==='offline'&&offline)result.yield+=p;
  if(effect==='shallow'&&mine<=25||effect==='deep'&&mine>=51||effect==='earth'&&biome<=2||effect==='frozen'&&biome===5||effect==='volcanic'&&biome===6||effect==='crystal'&&[3,8].includes(biome))result.strength+=p;
  if(effect==='mentor'){result.xp+=p;result.teamXP=Math.max(result.teamXP,p/3);}
  if(effect==='leader')result.aura=Math.max(result.aura,p);
  if(effect==='cadence'&&count>=3)result.speed+=p;
  if(effect==='precision'){result.strength+=p/2;result.speed+=p/2;}
  if(effect==='harmony'){result.yield+=p/2;result.xp+=p/2;}
  if(effect==='potency'){result.strength+=p/2;result.yield+=p/2;}
  if(effect==='abundance'){result.gem+=p;result.essence+=p;}
  if(effect==='time'){if(offline)result.yield+=p;result.xp+=p/2;}
  if(effect==='origin'){result.strength+=p/3;result.speed+=p/3;result.yield+=p/3;}
 };
 const unique=item?.uniqueId&&uniques.get(item.uniqueId);if(unique)apply(unique.trait,unique.bonus);const exclusive=exclusivePickaxe(item?.exclusiveId);if(exclusive)apply(exclusive.effect,exclusive.bonus);
 for(const enchant of item?.enchantments||[]){const essence=ESSENCES.find(e=>e.id===enchant.essence);if(essence)apply(essence.effect,essence.bonus);}
 for(const k of Object.keys(result))result[k]=Math.min(result[k],k==='strength'?.6:.5);
 return result;
}
export function applyEnchantment(s,a){
 const essence=ESSENCES.find(e=>e.id===a.essence),miner=s.miners.find(m=>!m.listed&&m.toolId===a.toolId&&m.tool!==null);
 const item=s.tools.find(t=>t.id===a.toolId)||miner?.toolItem;
 if(!item||!essence)throw new Error('Picareta ou essência indisponível.');
 if(!Number.isInteger(a.slot)||a.slot<0||a.slot>=item.slots)throw new Error('Slot de encantamento inválido.');
 if((s.essences[essence.id]||0)<1)throw new Error('Você não possui esta essência.');
 if(item.enchantments.some(e=>e.essence===essence.id))throw new Error('Esta passiva já está aplicada à picareta.');
 const cost=enchantCost(item,essence);if(s.gold<cost)throw new Error('Ouro insuficiente para encantar.');
 s.gold-=cost;s.essences[essence.id]--;
 const serial=s.enchantSerial=(s.enchantSerial||0)+1,success=random(`${s.contractSeed||s.created}:enchant:${serial}`)()<essence.chance;
 if(success){item.enchantments=item.enchantments.filter(e=>e.slot!==a.slot);item.enchantments.push({slot:a.slot,essence:essence.id});item.enchantments.sort((a,b)=>a.slot-b.slot);}
 s.lastEnchantment={toolId:item.id,essence:essence.id,slot:a.slot,success,serial};
 return success;
}

export function ensureRelics(s){s.crystals??={};s.foundCrystals??={};s.essences??={};s.relicCarry??=0;s.relicIndex??=0;s.enchantSerial??=0;}
export function rollRelicDrop(s,index,{gem=0,essence=0,luck=1}={}){
 const r=random(`${s.contractSeed||s.created}:relic-drop:${index}`),drops=[];
 if(r()<Math.min(1,CRYSTAL_CHANCE*(1+Math.min(.5,gem))*luck)){const c=CRYSTALS[Math.floor(r()*CRYSTALS.length)];drops.push({kind:'crystal',id:c.id,name:c.name});}
 if(r()<Math.min(1,ESSENCE_CHANCE*(1+Math.min(.5,essence))*luck)){const v=r(),roll=luck===1?v:1-(1-v)**luck,weights=[.55,.25,.12,.05,.025,.005];let rarity=0,total=0;for(let i=0;i<weights.length;i++){total+=weights[i];if(roll<total){rarity=i;break;}}const e=ESSENCES[rarity*4+Math.floor(r()*4)];drops.push({kind:'essence',id:e.id,name:e.name});}
 if(r()<Math.min(1,PICKAXE_DROP_CHANCE*luck)){const tier=MINES[s.mine-1].tool;if(r()<Math.min(1,.05*luck)){const choices=UNIQUE_PICKAXES.filter(t=>t.tier<=tier),u=choices[Math.floor(r()*choices.length)];drops.push({kind:'tool',tier:u.tier,uniqueId:u.id,name:u.name});}else drops.push({kind:'tool',tier,name:TOOLS[tier].name});}
 return drops;
}
export function settleRelics(s,seconds,bonuses,createItem,summary){
 s.relicCarry+=seconds;
 while(s.relicCarry+1e-7>=RELIC_INTERVAL){s.relicCarry-=RELIC_INTERVAL;
  for(const d of rollRelicDrop(s,s.relicIndex++,bonuses)){
   let quantity=1;
   if(d.kind==='crystal'||d.kind==='essence'){
    s.relicYieldCarry??={};const key=`${d.kind}:${d.id}`,amount=(bonuses.yield||1)+(s.relicYieldCarry[key]||0);quantity=Math.floor(amount+1e-8);s.relicYieldCarry[key]=amount-quantity;
   }
   if(d.kind==='crystal'){s.crystals[d.id]=Math.min(GOLD_LIMIT,(s.crystals[d.id]||0)+quantity);s.foundCrystals[d.id]=true;}
   if(d.kind==='essence')s.essences[d.id]=Math.min(GOLD_LIMIT,(s.essences[d.id]||0)+quantity);
   if(d.kind==='tool')s.tools.push(createItem(s,d.tier,d.uniqueId?{uniqueId:d.uniqueId}:{}));
   summary.relicDrops.push({...d,quantity});summary.drops.push(d.name);
  }
 }
}
