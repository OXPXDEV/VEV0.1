import {sameOrigin} from '../production/origin.mjs';
import {EXCLUSIVE_MINERS,exclusiveToolSpec,exclusivePickaxe} from './exclusives.mjs';
import {chestItem} from './chests.mjs';
import {RESOURCES,TOOLS,RARITIES,PASSIVES,xpThreshold,GOLD_LIMIT,random} from './catalog.mjs';
import {CRYSTALS,ESSENCES,uniqueDefinition,equippedTool} from './relics.mjs';
import {createMiner,createToolItem,addXP,releaseTool,applyAction,createState,createPlayerState,slotOwned} from './engine.mjs';
import {MINER_APPEARANCES} from './miner-art.mjs';
import {levelThreshold} from './mine-levels.mjs';
import {FOREST_KINDS} from './forest-catalog.mjs';
import {grantForestItem} from './forest.mjs';
import {FISHING_KINDS} from './fishing-catalog.mjs';
import {grantFishingItem} from './fishing.mjs';

const fail=message=>{throw Error(message);};
export function integer(value,min,max,label='Valor'){if(!Number.isSafeInteger(value)||value<min||value>max)fail(`${label}: use um inteiro entre ${min} e ${max}.`);return value;}
const name=value=>{if(typeof value!=='string'||value.trim().length<2||value.trim().length>60)fail('O nome deve ter entre 2 e 60 caracteres.');return value.trim();};
export function adminAllowed(id,configured){return typeof id==='string'&&!!id&&typeof configured==='string'&&configured.split(',').map(x=>x.trim()).filter(Boolean).includes(id);}
export const adminSameOrigin=(origin,url)=>sameOrigin(origin,url);
function setLevel(m,level){integer(level,1,20,'Nível');m.level=1;m.xp=0;m.history=[];m.growth={strength:0,speed:0,luck:0,efficiency:0};addXP(m,xpThreshold(level));}
function editableMiner(s,id){const m=s.miners.find(x=>x.id===id);if(!m||m.listed)fail('Minerador indisponível. Retire o anúncio antes de editar.');return m;}
function toolRef(s,id){const miner=s.miners.find(m=>!m.listed&&m.tool!==null&&m.toolId===id),item=s.tools.find(t=>t.id===id)||miner&&equippedTool(miner);if(!item)fail('Picareta não encontrada. Retire seu anúncio antes de editar.');if(miner)miner.toolItem=item;return {item,miner};}
function stock(s,a){
 if(a.kind==='ore'){integer(a.itemId,1,RESOURCES.length,'Minério');return [s.ores,a.itemId];}
 if(a.kind==='crystal'||a.kind==='essence'){const catalog=a.kind==='crystal'?CRYSTALS:ESSENCES;if(!catalog.some(x=>x.id===a.itemId))fail('Relíquia inválida.');return [a.kind==='crystal'?s.crystals:s.essences,a.itemId];}
 if(a.kind==='chest'||a.kind==='chestKey'){const item=chestItem(a.kind,a.itemId);if(!item)fail('Baú ou chave inválida.');return [s.chestLoot,item.stock];}
 fail('Categoria inválida.');
}
// Called on a private copy. Validation failures never partially change a save.
export function applyAdminChange(original,a,{target='',actor='',seed='',now=Date.now()}={}){
 const s=structuredClone(original);
 switch(a.type){
 case 'profile':{
  if(a.name!==undefined)s.name=name(a.name);
  for(const k of ['gold','lumita'])if(a[k]!==undefined)s[k]=integer(a[k],0,GOLD_LIMIT,k==='gold'?'Ouro':'Lumita');
  break;
 }
 case 'progression':{
  const depth=integer(a.depth,1,1000,'Profundidade'),current=integer(a.currentDepth,1,depth,'Destino atual'),slots=integer(a.slots,2,20,'Espaços');
  s.unlockedDepth=depth;s.rank=Math.floor((depth-1)/10)+1;s.mine=Math.floor((current-1)/10)+1;s.mineLevel=(current-1)%10+1;
  s.explorationXP=levelThreshold(s.rank,(depth-1)%10+1);s.expeditionComplete=depth===1000&&a.completed===true;
  if(s.expeditionComplete)s.completedAt=now;else delete s.completedAt;
  s.autoUnlock=false;s.autoAdvance=false;s.goldSlots=Math.min(8,slots-2);s.teamSlotVersion=2;s.lumitaSlots=Math.max(0,slots-10);
  s.teamSlots=s.teamSlots.map((id,i)=>slotOwned(s,i)?id:null);for(const m of s.miners){m.active=s.teamSlots.includes(m.id);m.progress=0;}s.sector++;
  break;
 }
 case 'stock':{
  if(FOREST_KINDS.includes(a.kind)){if(a.mode!=='add')fail('Itens florestais usam entrega administrativa para preservar os transportes.');grantForestItem(s,a.kind,a.itemId,a.quantity,{seed,now});break;}
  if(FISHING_KINDS.includes(a.kind)){if(a.mode!=='add')fail('Itens de pesca usam entrega administrativa; alterações não removem capturas em transporte.');grantFishingItem(s,a.kind,a.itemId,a.quantity,{seed,now});break;}
  const [bag,id]=stock(s,a),quantity=integer(a.quantity,0,1e12,'Quantidade');if(!['set','add','remove'].includes(a.mode))fail('Modo inválido.');
  const next=a.mode==='set'?quantity:(bag[id]||0)+(a.mode==='remove'?-quantity:quantity);integer(next,0,1e12,'Estoque resultante');bag[id]=next;
  if(a.discover===true&&next>0){if(a.kind==='ore')s.minedOres[id]=true;if(a.kind==='crystal')s.foundCrystals[id]=true;}break;
 }
 case 'grantMiner':{
  const quantity=integer(a.quantity,1,20,'Quantidade');if(s.miners.length+quantity>1000)fail('Limite administrativo de 1.000 mineradores por jogador.');
  integer(a.skin,0,MINER_APPEARANCES.length-1,'Aparência');integer(a.rarity,0,RARITIES.length-1,'Raridade');integer(a.level,1,20,'Nível');
  if(a.passive!==-1)integer(a.passive,0,PASSIVES.length-1,'Passiva');
  for(let i=0;i<quantity;i++){const m=createMiner(`${seed}:admin:${i}`,a.rarity);m.skin=a.skin;const exclusive=EXCLUSIVE_MINERS.find(x=>x.skin===m.skin);if(exclusive){m.exclusiveId=exclusive.id;m.name=exclusive.name;}if(a.passive!==-1)m.passive=a.passive;if(a.name)m.name=name(a.name);setLevel(m,a.level);s.miners.push(m);}break;
 }
 case 'grantForest':{grantForestItem(s,a.kind,a.itemId,a.quantity,{seed,now,rarity:a.rarity??0,level:a.level??1,passive:a.passive??-1});break;}
 case 'grantFishing':{grantFishingItem(s,a.kind,a.itemId,a.quantity,{seed,now,rarity:a.rarity??0,level:a.level??1,passive:a.passive??-1});break;}
 case 'editMiner':{
  const m=editableMiner(s,a.id);m.name=name(a.name);m.skin=integer(a.skin,0,MINER_APPEARANCES.length-1,'Aparência');const exclusive=EXCLUSIVE_MINERS.find(x=>x.skin===m.skin);if(exclusive)m.exclusiveId=exclusive.id;else delete m.exclusiveId;m.rarity=integer(a.rarity,0,5,'Raridade');m.passive=integer(a.passive,0,PASSIVES.length-1,'Passiva');
  for(const k of ['strength','speed','luck','efficiency']){const n=a.base?.[k];if(typeof n!=='number'||!Number.isFinite(n)||n<.01||n>100)fail('Atributos devem estar entre 0,01 e 100.');m.base[k]=n;}
  if(a.level!==m.level)setLevel(m,a.level);else integer(a.level,1,20,'Nível');m.progress=0;break;
 }
 case 'removeMiner':{
  const m=editableMiner(s,a.id);if(s.miners.filter(x=>!x.listed).length<=1)fail('Mantenha pelo menos um minerador disponível.');
  releaseTool(s,m);s.teamSlots=s.teamSlots.map(id=>id===m.id?null:id);s.miners=s.miners.filter(x=>x.id!==m.id);break;
 }
 case 'grantTool':{
  const quantity=integer(a.quantity,1,100,'Quantidade');if(s.tools.length+quantity>2000)fail('Limite administrativo de 2.000 picaretas livres.');
  const exclusive=a.exclusiveId?exclusivePickaxe(a.exclusiveId):null;if(a.exclusiveId&&!exclusive)fail('Picareta exclusiva inválida.');const unique=a.uniqueId?uniqueDefinition(a.uniqueId):null;if(a.uniqueId&&!unique)fail('Receita única inválida.');
  const spec=exclusive?exclusiveToolSpec(exclusive.id,s.rank):null,tier=spec?spec.tier:unique?unique.tier:integer(a.tier,0,TOOLS.length-1,'Picareta');integer(a.slots,0,3,'Slots');
  for(let i=0;i<quantity;i++){const tool=createToolItem(s,tier,{...(unique?{uniqueId:unique.id}:{}),...(spec||{}),...(a.slots?{slots:a.slots}:{})});if(exclusive)tool.enchantments=[{slot:0,essence:ESSENCES[Math.floor(random(`${seed}:shop-essence:${i}`)()*ESSENCES.length)].id}];s.tools.push(tool);}break;
 }
 case 'editTool':{
  const {item}=toolRef(s,a.id),slots=integer(a.slots,1,3,'Slots');if(!Array.isArray(a.enchantments)||a.enchantments.length>slots)fail('Encantamentos inválidos.');
  const seen=new Set(),effects=new Set();for(const e of a.enchantments){integer(e.slot,0,slots-1,'Slot');if(!ESSENCES.some(x=>x.id===e.essence)||seen.has(e.slot)||effects.has(e.essence))fail('Slots e essências não podem se repetir.');seen.add(e.slot);effects.add(e.essence);}
  item.slots=slots;item.enchantments=structuredClone(a.enchantments);break;
 }
 case 'removeTool':{const {miner}=toolRef(s,a.id);if(miner){miner.tool=null;miner.toolId=null;miner.toolItem=null;miner.progress=0;}else s.tools=s.tools.filter(t=>t.id!==a.id);break;}
 case 'team':{if(!['assign','equip'].includes(a.action?.type))fail('Ação de equipe inválida.');applyAction(s,a.action,now);break;}
 case 'suspend':{if(typeof a.suspended!=='boolean')fail('Situação inválida.');if(target===actor&&a.suspended)fail('O administrador não pode suspender a própria conta.');s.adminSuspended=a.suspended;s.lastAt=now;s.onlineUntil=0;break;}
 case 'reset':{if(a.confirmation!=='RESETAR')fail('Digite RESETAR para confirmar.');return createPlayerState(target,s.name,now);}
 default:fail('Operação administrativa desconhecida.');
 }
 return s;
}
