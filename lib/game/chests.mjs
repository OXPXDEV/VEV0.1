import {DROP_TABLE,MINES,RESOURCES,random,GOLD_LIMIT} from './catalog.mjs';
import {DEPTH_COSTS} from './balance.mjs';
import {DEFAULT_UNIQUE_CHEST,drawUniquePrize,uniqueRewardOdds} from './unique-chest.mjs';

export const CHEST_INTERVAL=60,CHEST_CHANCE=.03,CHEST_KEY_CHANCE=.02;
export const CHEST_RARITY_WEIGHTS=[.60,.30,.08,.017,.0027,.0003];
export const LURITA_RARITY_WEIGHTS=[0,0,0,.80,.18,.02];
export const CHEST_NAME='Baú de Mineração',CHEST_KEY_NAME='Chave de Mineração';
export const MAX_CHEST_MARKET_LOT=1_000_000;
export const CHEST_FAMILIES=[
 {id:'mining',name:'Mineração',chestId:'expedition-chest',keyId:'expedition-key',chestStock:'chests',keyStock:'keys',chestName:CHEST_NAME,keyName:CHEST_KEY_NAME,chance:CHEST_CHANCE,keyChance:CHEST_KEY_CHANCE,color:'#d5b673',rarity:3,reward:'miner',description:'Um minerador de nível 1, com aparência, atributos e passiva aleatórios. As raridades acompanham as minas descobertas.'},
 {id:'ore',name:'Minérios',chestId:'ore-chest',keyId:'ore-key',chestStock:'oreChests',keyStock:'oreKeys',chestName:'Baú de Minérios',keyName:'Chave de Minérios',chance:.015,keyChance:.01,color:'#82d7d7',rarity:2,reward:'ores',description:'Um pacote de Pedra e do minério principal da mina em exploração. A quantidade acompanha o nível da mina no momento da abertura.'},
 {id:'lurita',name:'Lurita',chestId:'lurita-chest',keyId:'lurita-key',chestStock:'luritaChests',keyStock:'luritaKeys',chestName:'Baú Lurita',keyName:'Chave Lurita',chance:.0006,keyChance:.0004,color:'#c99bf4',rarity:5,reward:'miner',description:'Somente mineradores Épicos (80%), Lendários (18%) e Míticos (2%), em qualquer mina. Aparência, atributos e passiva aleatórios.'},
 {id:'unique',name:'Único',chestId:'unique-chest',keyId:'',chestStock:'uniqueChests',keyStock:'',chestName:'Baú Único',keyName:'',chance:0,keyChance:0,color:'#f5d49a',rarity:5,reward:'unique',description:'Quatro mineradores e quatro picaretas exclusivos, além de Ouro, chaves e baús. Compre na loja oficial por Lumita. Abre sem chave.'},
];
export const chestFamily=(id='mining')=>CHEST_FAMILIES.find(f=>f.id===id);
export const CHEST_ITEMS=CHEST_FAMILIES.flatMap(f=>[
 {id:f.chestId,kind:'chest',stock:f.chestStock,name:f.chestName,family:f.id,chance:f.chance,rarity:f.rarity,color:f.color},
 {id:f.keyId,kind:'chestKey',stock:f.keyStock,name:f.keyName,family:f.id,chance:f.keyChance,rarity:f.rarity,color:f.color},
].filter(x=>x.id));
// Omitted IDs retain compatibility with existing mining chest offers and clients.
/** @param {string} kind @param {string=} id */
export const chestItem=(kind,id=undefined)=>CHEST_ITEMS.find(item=>item.kind===kind&&(id===undefined?item.family==='mining':item.id===id));
/** @param {any} state @param {string} kind @param {string=} id */
export const chestStock=(state,kind,id=undefined)=>state.chestLoot?.[chestItem(kind,id)?.stock]||0;
export const availableChestOpenings=state=>CHEST_FAMILIES.reduce((n,f)=>n+(f.keyId?Math.min(chestStock(state,'chest',f.chestId),chestStock(state,'chestKey',f.keyId)):chestStock(state,'chest',f.chestId)),0);
/** @param {any} state @param {string} kind @param {number} quantity @param {string=} itemId */
export function reserveMarketChest(state,kind,quantity,itemId=undefined){
 const item=chestItem(kind,itemId);
 if(!item||!Number.isSafeInteger(quantity)||quantity<1||quantity>MAX_CHEST_MARKET_LOT)throw Error('Baú, chave ou quantidade inválida.');
 if(chestStock(state,kind,item.id)<quantity)throw Error('Baús ou chaves insuficientes no inventário.');
 if(state.tutorial?.kitClaimed&&!state.tutorial.minerId&&['expedition-chest','expedition-key'].includes(item.id)&&chestStock(state,kind,item.id)-quantity<1)throw Error('Guarde o baú e a chave do tutorial para receber seu primeiro minerador.');
 ensureChestLoot(state)[item.stock]-=quantity;return {id:item.id};
}
export function receiveMarketChest(state,kind,item,quantity){
 const definition=chestItem(kind,item?.id);
 if(typeof item?.id!=='string'||!definition||!Number.isSafeInteger(quantity)||quantity<1||quantity>MAX_CHEST_MARKET_LOT)throw Error('Lote de baús ou chaves inválido.');
 const total=chestStock(state,kind,definition.id)+quantity;if(!Number.isSafeInteger(total)||total>GOLD_LIMIT)throw Error('Limite de itens do inventário atingido.');
 ensureChestLoot(state)[definition.stock]=total;
}
export function ensureChestLoot(state){
 state.chestLoot??={};const loot=state.chestLoot;
 for(const key of [...CHEST_ITEMS.map(x=>x.stock),'index','opened'])if(!Number.isSafeInteger(loot[key])||loot[key]<0)loot[key]=0;
 if(!Number.isFinite(loot.carry)||loot.carry<0)loot.carry=0;
 loot.pending??=null;loot.last??=null;return loot;
}
export function chestOdds(rank=1,family='mining'){
 const f=chestFamily(family);if(!f)throw Error('Tipo de baú inválido.');if(f.reward==='ores'||f.reward==='unique')return [];
 if(f.id==='lurita')return LURITA_RARITY_WEIGHTS.map((chance,rarity)=>({rarity,chance,unlocksAt:1}));
 const unlocked=new Set([0,1,...DROP_TABLE.filter(t=>rank>=t.mine).map(t=>t.rarity)]);
 const total=CHEST_RARITY_WEIGHTS.reduce((n,w,i)=>n+(unlocked.has(i)?w:0),0);
 return CHEST_RARITY_WEIGHTS.map((weight,rarity)=>({rarity,chance:unlocked.has(rarity)?weight/total:0,unlocksAt:rarity<2?1:DROP_TABLE.find(t=>t.rarity===rarity).mine}));
}
export function rollChestRarity(rank,roll,family='mining'){
 const odds=chestOdds(rank,family);if(!odds.length)throw Error('Este baú contém materiais.');let total=0;
 for(const entry of odds){total+=entry.chance;if(entry.chance>0&&roll<total)return entry.rarity;}
 return odds.filter(e=>e.chance>0).at(-1).rarity;
}
export function settleChests(state,seconds,summary,{enabled=true,luck=1}={}){
 const loot=ensureChestLoot(state);loot.carry+=seconds;
 const attempts=Math.floor((loot.carry+1e-7)/CHEST_INTERVAL);loot.carry-=attempts*CHEST_INTERVAL;
 if(!enabled){loot.index+=attempts;return;}
 const found=Object.fromEntries(CHEST_ITEMS.map(item=>[item.id,0]));
 for(let i=0;i<attempts;i++){
  const index=loot.index++,seed=state.contractSeed||state.created;
  for(const f of CHEST_FAMILIES){
   if(f.id==='unique')continue;
   const r=random(f.id==='mining'?`${seed}:chest-drop:${index}`:`${seed}:chest-variant-drop:${index}:${f.id}`);
   if(r()<Math.min(1,f.chance*luck)){loot[f.chestStock]=Math.min(GOLD_LIMIT,loot[f.chestStock]+1);found[f.chestId]++;}
   if(r()<Math.min(1,f.keyChance*luck)){loot[f.keyStock]=Math.min(GOLD_LIMIT,loot[f.keyStock]+1);found[f.keyId]++;}
  }
 }
 summary.chestDrops??=[];
 for(const item of CHEST_ITEMS)if(found[item.id])summary.chestDrops.push({kind:item.kind==='chestKey'?'key':'chest',family:item.family,itemId:item.id,quantity:found[item.id],name:item.name});
}
export function oreChestQuote(state){
 const mine=MINES[state.mine-1],level=state.mineLevel||1,cost=DEPTH_COSTS[(state.mine-1)*10+level-1];
 return {mine:mine.id,level,items:cost.requirements.map(item=>({id:item.id,name:RESOURCES[item.id-1].ore,min:Math.max(item.id===1?20:5,Math.floor(item.quantity*.08)),max:Math.max(item.id===1?30:8,Math.floor(item.quantity*.12))}))};
}
export function openMinerChest(state,action,createMiner,seed,now,{uniqueSettings=DEFAULT_UNIQUE_CHEST,createToolItem=null}={}){
 const family=chestFamily(action.family);if(!family)throw Error('Tipo de baú inválido.');
 const loot=ensureChestLoot(state),id=action.key;
 if(typeof id!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(id))throw Error('Identificador de abertura inválido.');
 if(loot.pending?.id===id)return loot.pending;
 if(loot.last?.id===id)return loot.last;
 if(loot.pending)throw Error('Revele e guarde o prêmio do baú anterior antes de abrir outro.');
 const quantity=action.quantity===undefined?1:action.quantity;
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>5)throw Error('Escolha de 1 a 5 baús por abertura.');
 if(quantity>1){
  if(loot[family.chestStock]<quantity||family.keyStock&&loot[family.keyStock]<quantity)throw Error('Baús ou chaves insuficientes para esta quantidade.');
  const staged=structuredClone(state),receipts=[],entropy=seed||crypto.randomUUID();
  for(let i=0;i<quantity;i++){
   const receipt=openMinerChest(staged,{...action,key:`${id.slice(0,68)}-${i+1}`,quantity:1},createMiner,`${entropy}:batch:${i}`,now,{uniqueSettings,createToolItem});
   receipts.push(receipt);staged.chestLoot.pending=null;
  }
  const batch={id,family:family.id,quantity,receipts,serial:staged.chestLoot.opened,rank:state.rank,at:now};
  staged.chestLoot.pending=batch;Object.assign(state,staged);return batch;
 }
 if(loot[family.chestStock]<1||family.keyStock&&loot[family.keyStock]<1)throw Error(family.keyStock?`Você precisa de 1 ${family.chestName} e 1 ${family.keyName}.`:`Você precisa de 1 ${family.chestName}.`);
 const entropy=seed||crypto.randomUUID(),rank=state.rank;
 if(family.id==='unique'){
  const staged=structuredClone(state),prize=drawUniquePrize(staged,uniqueSettings,entropy,createMiner,createToolItem);
  if(prize.kind==='chest'||prize.kind==='chestKey'){receiveMarketChest(staged,prize.kind,{id:prize.itemId},prize.quantity);prize.name=chestItem(prize.kind,prize.itemId).name;}
  const receipt={id,serial:loot.opened+1,family:'unique',prize,...(prize.miner?{miner:prize.miner}:{}),pool:uniqueRewardOdds(uniqueSettings).map(x=>x.id==='keys'||x.id==='chests'?{...x,itemId:uniqueSettings[x.id].itemId,name:chestItem(x.kind,uniqueSettings[x.id].itemId).name}:x),settingsVersion:uniqueSettings.version||1,rank,at:now};
  staged.chestLoot.uniqueChests--;staged.chestLoot.opened++;staged.chestLoot.pending=receipt;staged.events=[{kind:'chest',text:`${prize.name} saiu do Baú Único.`,at:now},...staged.events].slice(0,30);Object.assign(state,staged);return receipt;
 }
 let miner,materials;
 if(family.reward==='miner'){
  miner=createMiner(`chest-miner:${entropy}`,rollChestRarity(rank,random(`chest-rarity:${entropy}`)(),family.id));miner.toolId=null;miner.toolItem=null;
  if(state.miners.some(m=>m.id===miner.id))throw Error('Não foi possível gerar o minerador. Tente novamente.');
 }else{
  const quote=oreChestQuote(state),r=random(`ore-chest:${entropy}`);
  materials={mine:quote.mine,level:quote.level,items:quote.items.map(item=>({id:item.id,name:item.name,quantity:item.min+Math.floor(r()*(item.max-item.min+1))}))};
  if(materials.items.some(item=>(state.ores[item.id]||0)+item.quantity>GOLD_LIMIT))throw Error('Seu estoque está cheio. Libere espaço antes de abrir.');
 }
 const receipt={id,serial:loot.opened+1,family:family.id,...(miner?{miner:structuredClone(miner)}:{materials}),rank,at:now};
 loot[family.chestStock]--;loot[family.keyStock]--;loot.opened++;
 if(miner)state.miners.push(miner);else for(const item of materials.items)state.ores[item.id]=(state.ores[item.id]||0)+item.quantity;
 loot.pending=receipt;state.events=[{kind:'chest',text:miner?`${miner.name} saiu do ${family.chestName}.`:'Um pacote de materiais saiu do Baú de Minérios.',at:now},...state.events].slice(0,30);
 return receipt;
}
export function acknowledgeChest(state,id){
 const loot=ensureChestLoot(state);
 if(loot.last?.id===id&&!loot.pending)return;
 if(!loot.pending||loot.pending.id!==id)throw Error('Este prêmio não está pendente. Sincronize a expedição.');
 loot.last=loot.pending;loot.pending=null;
}
