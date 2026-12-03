import {ESSENCES} from './relics.mjs';
import {random,GOLD_LIMIT} from './catalog.mjs';
import {EXCLUSIVE_MINERS,EXCLUSIVE_PICKAXES,exclusiveToolSpec} from './exclusives.mjs';
export const UNIQUE_REWARDS=[...EXCLUSIVE_MINERS.map(x=>({id:x.id,kind:'miner',name:x.name,exclusive:x})),...EXCLUSIVE_PICKAXES.map(x=>({id:x.id,kind:'tool',name:x.name,exclusive:x})),{id:'gold',kind:'gold',name:'Ouro'},{id:'keys',kind:'chestKey',name:'Chaves'},{id:'chests',kind:'chest',name:'Baús'}];
export const DEFAULT_UNIQUE_CHEST={weights:Object.fromEntries(UNIQUE_REWARDS.map(x=>[x.id,x.kind==='gold'?30:x.id==='keys'||x.id==='chests'?15:5])),gold:{min:500,max:1500},keys:{itemId:'expedition-key',min:2,max:5},chests:{itemId:'ore-chest',min:1,max:2}};
const int=(n,min,max)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(`Use quantidades inteiras entre ${min} e ${max}.`);return n;};
export function validateUniqueSettings(input){
 if(!input||typeof input!=='object')throw Error('Configuração de baú inválida.');
 const weights=Object.fromEntries(UNIQUE_REWARDS.map(r=>[r.id,int(input.weights?.[r.id],0,10000)]));if(!Object.values(weights).some(x=>x>0))throw Error('Ative ao menos uma recompensa.');
 const range=(v,max)=>{const min=int(v?.min,1,max),end=int(v?.max,min,max);return {min,max:end};};
 const gold=range(input.gold,1e12),keys={...range(input.keys,100),itemId:input.keys?.itemId},chests={...range(input.chests,100),itemId:input.chests?.itemId};
 if(!['expedition-key','ore-key','lurita-key'].includes(keys.itemId)||!['expedition-chest','ore-chest','lurita-chest'].includes(chests.itemId))throw Error('Escolha os tipos de baús e chaves das recompensas.');
 return {weights,gold,keys,chests};
}
export function uniqueRewardOdds(settings=DEFAULT_UNIQUE_CHEST){const c=validateUniqueSettings(settings),total=Object.values(c.weights).reduce((a,b)=>a+b,0);return UNIQUE_REWARDS.map(r=>({...r,chance:c.weights[r.id]/total}));}
// Returns a complete receipt. The caller commits the inventory and debit atomically.
export function drawUniquePrize(state,settings,seed,createMiner,createToolItem){
 const config=validateUniqueSettings(settings),odds=uniqueRewardOdds(config),r=random(`unique-chest:${seed}`),roll=r();let sum=0;const reward=odds.find(x=>{sum+=x.chance;return x.chance>0&&roll<sum;})||odds.filter(x=>x.chance>0).at(-1);
 if(reward.kind==='miner'){
  if(state.miners.length>=1000)throw Error('Sua coleção atingiu o limite de mineradores.');const def=reward.exclusive,m=createMiner(`exclusive-chest:${seed}`,4);m.exclusiveId=def.id;m.name=def.name;m.skin=def.skin;m.toolId=null;m.toolItem=null;state.miners.push(m);return {kind:'miner',name:m.name,miner:structuredClone(m)};
 }
 if(reward.kind==='tool'){
  if(typeof createToolItem!=='function')throw Error('Não foi possível preparar a ferramenta.');if(state.tools.length>=2000)throw Error('Sua coleção atingiu o limite de picaretas.');const spec=exclusiveToolSpec(reward.id,state.rank),tool=createToolItem(state,spec.tier,spec);
  // Existing essence passives combine with the exclusive passive and crystal trait.
  const essences=ESSENCES.map(x=>x.id);
  tool.enchantments=[{slot:0,essence:essences[Math.floor(r()*essences.length)]}];state.tools.push(tool);return {kind:'tool',name:reward.name,tool:structuredClone(tool)};
 }
 const range=config[reward.id],quantity=range.min+Math.floor(r()*(range.max-range.min+1));
 if(reward.kind==='gold'){if(state.gold+quantity>GOLD_LIMIT)throw Error('Limite de Ouro atingido.');state.gold+=quantity;return {kind:'gold',name:'Ouro',quantity};}
 return {kind:reward.kind,name:reward.name,itemId:range.itemId,quantity};
}
