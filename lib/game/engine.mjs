import {recordPassActivity,passStepSeconds} from './pass-activity.mjs';
import {exclusiveMiner} from './exclusives.mjs';
import {MINES,RESOURCES,TOOLS,RARITIES,PASSIVES,DROP_TABLE,XP_CAP,xpThreshold,levelFromXP,random,hash,GOLD_LIMIT} from './catalog.mjs';
import {sellOreItems} from './ore-sales.mjs';
import {normalizeTool,equippedTool,toolDefinition,toolBonuses,ensureRelics,settleRelics,uniqueDefinition,uniqueUnlocked,uniqueAffordable,applyEnchantment} from './relics.mjs';
import {currentMineLevel,unlockedMineLevel,atFrontier,nextDepth,mineAtLevel,depositPlan,resourceMix} from './mine-levels.mjs';
import {BALANCE_VERSION} from './balance.mjs';
import {ensureResourceProgression,unlockQuote,payDepth} from './resource-progression.mjs';
import {STANDARD_MINER_APPEARANCE_COUNT} from './miner-art.mjs';
import {ensureChestLoot,settleChests,openMinerChest,acknowledgeChest} from './chests.mjs';
import {ensureBoosts,activateBoost,boostMultiplier,boostBoundary} from './boosts.mjs';
import {mineDimensions} from './mine-expansion.mjs';
import {startTutorial,tutorialChest,tutorialNext} from './onboarding.mjs';
import {applyForestAction} from './forest.mjs';
import {applyFishingAction} from './fishing.mjs';
export const ONLINE_LEASE=60_000,OFFLINE_CAP=86_400_000,SECTOR_BLOCKS=64;
export const MINE_WIDTH=40,MINE_HEIGHT=28,MAX_WORKERS=20;
export const GAME_VERSION='0.42.1';
export const minerSpawn=(index,state={})=>{const {width,height}=mineDimensions(state);return {x:Math.round((4+index%5*8)*width/40),y:Math.round((2+Math.floor(index/5)*6)*height/28)};};
export const GOLD_SLOT_PRICES=[25000,100000,400000,1600000,6400000,25600000,102400000,409600000];
export const LUMITA_SLOT_PRICES=[2500,6000,15000,35000,80000,180000,400000,900000,2000000,4500000];
const NAMES=['Bento','Aurora','Otto','Íris','Gael','Maya','Nilo','Luna','Ravi','Jade','Theo','Cora','Nina','Dante','Lia','Hugo','Flora','Caio','Zara','Noah'];
const SURNAMES=['Pedrafranca','Luz do Veio','Martelo','da Montanha','Brasa','das Grutas','Cristal','Ferroforte','Vale Azul','Raizfunda'];
export function createMiner(seed,rarity=0){const r=random(seed);return {id:`m-${hash(seed).toString(36)}-${hash(String(seed).split('').reverse().join('')).toString(36)}`,seed:String(seed),name:`${NAMES[Math.floor(r()*NAMES.length)]} ${SURNAMES[Math.floor(r()*SURNAMES.length)]}`,
 rarity,skin:Math.floor(r()*STANDARD_MINER_APPEARANCE_COUNT),base:{strength:.9+r()*.2,speed:.92+r()*.16,luck:2+r()*3,efficiency:1+r()*.05},
 growth:{strength:0,speed:0,luck:0,efficiency:0},passive:Math.floor(r()*PASSIVES.length),xp:0,level:1,history:[],tool:null,active:false,progress:0,minedBlocks:0,carry:0,distribution:hash(seed)%20,listed:false};}
export function addXP(m,amount){if(m.level>=20)return;m.xp=Math.min(XP_CAP,m.xp+amount);if(Math.abs(m.xp-Math.round(m.xp))<1e-8)m.xp=Math.round(m.xp);const next=levelFromXP(m.xp);for(let l=m.level+1;l<=next;l++){
 const r=random(`${m.seed}:level:${l}`),bonuses={};for(const key of Object.keys(m.growth)){const v=[.005,.01,.015][Math.floor(r()*3)];bonuses[key]=v;m.growth[key]+=v;}
 m.history.push({level:l,bonuses});}m.level=next;}
export function createToolItem(s,tier,extra={}){
 let id;do{id=`pick-${hash(s.contractSeed||s.created).toString(36)}-${s.toolSerial=(s.toolSerial||0)+1}`;}while(s.tools.some(t=>t.id===id)||s.miners.some(m=>m.toolId===id));
 return normalizeTool({id,tier,...extra});
}
export function releaseTool(s,m){if(m.tool!==null){const item=equippedTool(m);s.tools.push({...item,id:m.toolId||createToolItem(s,m.tool).id});m.tool=null;m.toolId=null;m.toolItem=null;}}
export function ownedTools(s){return [...s.tools.map(t=>({...t,equippedBy:null,holderName:null})),...s.miners.filter(m=>!m.listed&&m.tool!==null).map(m=>({...equippedTool(m),equippedBy:m.id,holderName:m.name}))];}
export function referenceValue(m){const b=m.base,g=m.growth,quality=b.strength*.35+b.speed*.30+b.efficiency*.20+b.luck/3.5*.15,growth=g.strength*.35+g.speed*.30+g.efficiency*.20+g.luck*.15;return Math.round(400*RARITIES[m.rarity].value*(1+(m.level-1)*.04)*quality*(1+growth)*[1.04,1.04,1.06,1.08,1.04,1.025][m.passive]);}
export function effectiveStats(m){const g=m.growth,b=m.base,e=exclusiveMiner(m.exclusiveId)||{};return{strength:b.strength*(1+g.strength)*RARITIES[m.rarity].power*(m.passive===0?1.08:1)*(1+(e.strength||0)),speed:b.speed*(1+g.speed)*(m.passive===1?1.08:1)*(1+(e.speed||0)),luck:b.luck*(1+g.luck),efficiency:b.efficiency*(1+g.efficiency)*(m.passive===2?1.12:1)*(1+(e.efficiency||0))};}
const freeSlots=s=>s.teamSlotVersion===2?2:3;
export function availableSlots(s){return freeSlots(s)+(s.goldSlots||0)+(s.lumitaSlots||0);}
export function slotOwned(s,index){const base=freeSlots(s);return Number.isInteger(index)&&index>=0&&index<20&&(index<base+(s.goldSlots||0)||index>=10&&index<10+(s.lumitaSlots||0));}
export function slotOffer(s,currency){const prices=currency==='gold'?GOLD_SLOT_PRICES:LUMITA_SLOT_PRICES,count=s[currency==='gold'?'goldSlots':'lumitaSlots']||0;return count<prices.length?{currency,price:prices[count],slot:(currency==='gold'?freeSlots(s):10)+count}:null;}
export function assignedMiners(s){
 if(Array.isArray(s.teamSlots))return s.teamSlots.filter((id,index)=>id&&slotOwned(s,index)).map(id=>s.miners.find(m=>m.id===id&&m.active&&!m.listed)).filter(Boolean);
 return s.miners.filter(m=>m.active&&!m.listed).slice(0,MAX_WORKERS);
}
export function migrateState(s){
 if(s.schema<2||!Array.isArray(s.teamSlots)){
  const active=s.miners.filter(m=>m.active&&!m.listed).slice(0,20);
  s.goldSlots=Math.min(7,Math.max(0,active.length-3));s.lumitaSlots=Math.max(0,active.length-10);
  s.teamSlots=Array.from({length:20},(_,index)=>active[index]?.id||null);s.schema=2;s.teamSlotVersion=1;
  for(const m of active)if(m.tool===null)m.tool=0;
 }
 if(s.schema<3){
  s.toolSerial??=0;const used=new Set();
  for(const t of s.tools){if(typeof t.id!=='string'||used.has(t.id))t.id=createToolItem(s,t.tier).id;used.add(t.id);}
  for(const m of s.miners){if(m.tool===null){m.toolId=null;continue;}if(typeof m.toolId!=='string'||used.has(m.toolId))m.toolId=createToolItem(s,m.tool).id;used.add(m.toolId);}
  s.schema=3;
 }
 if(s.teamSlotVersion!==2){s.goldSlots=Math.min(8,(s.goldSlots||0)+1);s.teamSlotVersion=2;}
 s.tutorial??={version:1,step:'done',legacy:true};
 ensureBoosts(s);ensureMiningHistory(s);s.lockedOres??={};ensureRelics(s);ensureChestLoot(s);if(s.schema<7)delete s.unlockedDepth;
 for(const item of s.tools)normalizeTool(item);
 for(const m of s.miners)m.toolItem=m.tool===null?null:normalizeTool({...equippedTool(m)});
 if(s.schema<6||!Number.isInteger(s.mineLevel))s.mineLevel=Math.max(1,unlockedMineLevel(s));
 s.mineLevel=Math.max(1,Math.min(10,unlockedMineLevel(s)||1,s.mineLevel));
 ensureResourceProgression(s);s.schema=7;return s;
}
function ensureMiningHistory(s){
 if(s.minedOres)return;
 // Old saves did not record first extraction. Preserve existing discoveries
 // and previously owned recipes once; new market purchases never mark mining.
 s.minedOres=Object.fromEntries(Object.entries(s.ores).filter(([,n])=>n>0).map(([id])=>[id,true]));
 for(const t of ownedTools(s))for(const[id]of TOOLS[t.tier].recipe)s.minedOres[id]=true;
}
export const recipeUnlocked=(s,tool)=>!!tool&&tool.recipe.every(([id])=>!!s.minedOres?.[id]);
export function workingMiners(s){if(s.adminSuspended)return [];return assignedMiners(s).filter(m=>m.tool!==null);}
export function oreMiners(s){return workingMiners(s).filter(m=>m.tool>=MINES[s.mine-1].tool);}
export function rates(s,{offline=false,at=Date.now()}={}){
 const mine=mineAtLevel(s.mine,currentMineLevel(s)),workers=workingMiners(s),bonuses=workers.map(m=>{const b=toolBonuses(equippedTool(m),{mine:s.mine,offline,count:workers.length}),e=exclusiveMiner(m.exclusiveId);if(e){b.stone+=e.stone||0;b.xp+=e.xp||0;}return b;});
 const aura=(workers.some(m=>m.passive===3)?1.05:1)*(1+Math.max(0,...bonuses.map(b=>b.aura))),teamXP=Math.max(0,...bonuses.map(b=>b.teamXP));
 return workers.map((m,index)=>{const st=effectiveStats(m),item=equippedTool(m),b=bonuses[index];return{miner:m,bonuses:b,xpRate:(1+Math.min(.5,b.xp+teamXP))*boostMultiplier(s,'xp',at,m.id),stoneOnly:m.tool<mine.tool,
 seconds:Math.max(1.2,mine.hardness/(toolDefinition(item).power*st.strength*(1+b.strength)*aura)*2.2/(st.speed*(1+b.speed))),
 yield:st.efficiency*(1+b.yield)*(1+st.luck/100+(m.passive===5?.05:0))*(m.passive===4&&[3,8].includes(mine.biome)?1.15:1)*boostMultiplier(s,'drops',at)};});
}
export function createState(id,name,now=Date.now()){const m=createMiner(`${id}:starter`);m.active=true;m.tool=0;m.toolId=`initial-${m.id}`;m.toolItem=normalizeTool({id:m.toolId,tier:0});return {tutorial:{version:1,step:'done',legacy:true},teamSlotVersion:2,boostItems:{},activeBoosts:[],serverBoosts:[],schema:7,unlockedDepth:1,autoUnlock:false,balanceVersion:BALANCE_VERSION,expeditionComplete:false,progressionLog:[],mineLevel:1,crystals:{},foundCrystals:{},essences:{},relicCarry:0,relicIndex:0,enchantSerial:0,minedOres:{},lockedOres:{},toolSerial:0,goldSlots:0,lumitaSlots:0,teamSlots:Array.from({length:20},(_,i)=>i===0?m.id:null),realm:'test',name,mine:1,rank:1,explorationXP:0,gold:120,lumita:1000,held:0,ores:{},miners:[m],tools:[],
 chestLoot:{chests:0,keys:0,oreChests:0,oreKeys:0,luritaChests:0,luritaKeys:0,uniqueChests:0,index:0,carry:0,opened:0,pending:null,last:null},lastAt:now,onlineUntil:now+ONLINE_LEASE,dropCarry:0,dropIndex:0,blocks:0,totalOres:0,sector:0,autoAdvance:true,reducedEffects:false,events:[],created:now,contractSeed:`${id}:${now}`,hiredContracts:[],lastDaily:0,demoDepositUsed:0};}
// The populated state above is retained for simulations and the merchant NPC.
// Every real account (including an authorized reset) starts through this factory.
export function createPlayerState(id,name,now=Date.now()){
 const s=createState(id,name,now);s.miners=[];s.teamSlots.fill(null);
 s.tutorial={version:1,step:'welcome',kitClaimed:false,minerId:null,startedAt:null,completedAt:null};return s;
}
export function candidates(s,now=Date.now()){return [];}
export function addOre(s,id,count){if(count>0){ensureMiningHistory(s);s.ores[id]=Math.min(GOLD_LIMIT,(s.ores[id]||0)+count);s.minedOres[id]=true;}}
function addStoneLoot(s,m,count,bonus=0){const amount=count*(1+bonus)+(m.stoneCarry||0),whole=Math.floor(amount+1e-8);m.stoneCarry=amount-whole;addOre(s,1,whole);return whole;}
function distributeLoot(s,m,count,stoneBonus=0){
 const mine=mineAtLevel(s.mine,currentMineLevel(s)),mix=resourceMix(s.mine,mine.level,count,m.compositionCarry??hash(m.seed)%100);
 m.compositionCarry=mix.cursor;addOre(s,mine.oreId,mix.primary);if(mine.nextOreId)addOre(s,mine.nextOreId,mix.next);
 return mix.primary+mix.next+addStoneLoot(s,m,mix.stone,stoneBonus);
}
export function secondsToUnlock(s,work=rates(s),limit=Infinity){
 const q=unlockQuote(s);if(q.completed||!q.compatible||!atFrontier(s)||!work.length)return Infinity;
 if(q.affordable)return 0;
 const mine=mineAtLevel(s.mine,currentMineLevel(s));
 const enough=time=>{let stone=s.ores[1]||0,ore=s.ores[mine.oreId]||0;
  for(const w of work){const m=w.miner,blocks=Math.floor((m.progress||0)+time/w.seconds+1e-8),whole=Math.floor(blocks*w.yield+(m.carry||0)+1e-8);
   const mix=w.stoneOnly?{stone:whole,primary:0}:resourceMix(s.mine,mine.level,whole,m.compositionCarry??hash(m.seed)%100);
   stone+=Math.floor(mix.stone*(1+w.bonuses.stone)+(m.stoneCarry||0)+1e-8);ore+=mix.primary;
  }
  return stone>=q.requirements[0].quantity&&ore>=q.requirements[1].quantity;
 };
 let hi=Number.isFinite(limit)?limit:60;if(!Number.isFinite(limit))while(!enough(hi)&&hi<1e12)hi*=2;
 if(!enough(hi))return Infinity;let lo=0;
 for(let n=0;n<42;n++){const mid=(lo+hi)/2;if(enough(mid))hi=mid;else lo=mid;}
 return hi;
}
function automaticUnlock(s,summary,at){
 if(!s.autoUnlock||!s.autoAdvance||!atFrontier(s)||s.expeditionComplete)return false;
 const q=unlockQuote(s);if(!q.ready)return false;summary.unlocks.push(payDepth(s,{depth:q.stageDepth,balanceVersion:BALANCE_VERSION},at));recordPassActivity(s,{unlocked:1},at);return true;
}
export function settle(s,now=Date.now(),{rareDrops=true,stopAfterDepth=Infinity}={}){
 if(s.adminSuspended){s.lastAt=Math.max(s.lastAt,now);s.onlineUntil=0;return {offlineSeconds:0,ores:0,levels:[],drops:[],relicDrops:[],unlocks:[]};}
 ensureMiningHistory(s);ensureRelics(s);ensureChestLoot(s);ensureResourceProgression(s);if(!Number.isInteger(s.mineLevel))s.mineLevel=currentMineLevel(s);
 if(now<=s.lastAt)return {offlineSeconds:0,ores:0,levels:[],drops:[],relicDrops:[],unlocks:[]};
 const from=s.lastAt,onlineMs=Math.max(0,Math.min(now,s.onlineUntil)-from),offlineStart=Math.max(from,s.onlineUntil);
 const offlineMs=Math.max(0,Math.min(now,s.onlineUntil+OFFLINE_CAP)-offlineStart);
 const summary={offlineSeconds:offlineMs/1000,ores:0,levels:[],drops:[],relicDrops:[],unlocks:[]};
 for(const phase of[{seconds:onlineMs/1000,offline:false,start:from},{seconds:offlineMs*.25/1000,offline:true,start:offlineStart}]){let effective=phase.seconds,used=0;
 while(effective>1e-7){
  const eventAt=()=>phase.start+used*(phase.offline?4000:1000);
  while(automaticUnlock(s,summary,eventAt())){if(s.unlockedDepth>stopAfterDepth||s.expeditionComplete&&stopAfterDepth===1000){s.sector=Math.floor(s.blocks/SECTOR_BLOCKS);s.lastAt=eventAt();return summary;}}
  const work=rates(s,{offline:phase.offline,at:eventAt()});if(!work.length)break;let step=Math.min(effective,passStepSeconds(s,eventAt(),phase.offline),(boostBoundary(s,eventAt())-eventAt())/(phase.offline?4000:1000));const stoneBefore=s.ores[1]||0,materialsBefore=s.totalOres;
  const luck=boostMultiplier(s,'luck',eventAt());
  for(const {miner:m,xpRate} of work)if(m.level<20)step=Math.min(step,Math.max(1e-6,(xpThreshold(m.level+1)-m.xp)*60/xpRate));
  if(s.autoUnlock&&s.autoAdvance&&atFrontier(s))step=Math.min(step,Math.max(1e-6,secondsToUnlock(s,work,step)));
  for(const {miner:m,seconds,yield:y,stoneOnly,bonuses,xpRate} of work){m.progress+=step/seconds;const blocks=Math.floor(m.progress+1e-8);m.progress-=blocks;m.minedBlocks=(m.minedBlocks||0)+blocks;
   const amount=blocks*y+m.carry,whole=Math.floor(amount+1e-8);m.carry=amount-whole;const minted=stoneOnly?addStoneLoot(s,m,whole,bonuses.stone):distributeLoot(s,m,whole,bonuses.stone);summary.ores+=minted;s.blocks+=blocks;s.totalOres+=minted;
   const before=m.level;addXP(m,step/60*xpRate);if(m.level>before)summary.levels.push({name:m.name,from:before,to:m.level});}
  recordPassActivity(s,{stone:(s.ores[1]||0)-stoneBefore,ore:s.totalOres-materialsBefore-((s.ores[1]||0)-stoneBefore),materials:s.totalOres-materialsBefore,workSeconds:step},eventAt());
  settleChests(s,step,summary,{enabled:rareDrops,luck});
  if(rareDrops){
   settleRelics(s,step,{luck,yield:boostMultiplier(s,'drops',eventAt()),gem:work.reduce((n,w)=>n+w.bonuses.gem,0)/work.length,essence:work.reduce((n,w)=>n+w.bonuses.essence,0)/work.length},createToolItem,summary);
   s.dropCarry+=step;while(s.dropCarry+1e-7>=300){s.dropCarry-=300;const roll=random(s.created+':drop:'+s.dropIndex++)();let cumulative=0;
    for(const d of [...DROP_TABLE].reverse()){if(s.mine<d.mine)continue;cumulative+=d.chance*luck;if(roll<Math.min(1,cumulative)){const m=createMiner(s.created+':found:'+s.dropIndex,d.rarity);s.miners.push(m);summary.drops.push(m.name);recordPassActivity(s,{hired:1},eventAt());break;}}}
  }else{s.relicCarry+=step;const n=Math.floor((s.relicCarry+1e-7)/60);s.relicCarry-=n*60;s.relicIndex+=n;s.dropCarry+=step;const d=Math.floor((s.dropCarry+1e-7)/300);s.dropCarry-=d*300;s.dropIndex+=d;}
  effective-=step;used+=step;
  while(automaticUnlock(s,summary,eventAt())){if(s.unlockedDepth>stopAfterDepth||s.expeditionComplete&&stopAfterDepth===1000){s.sector=Math.floor(s.blocks/SECTOR_BLOCKS);s.lastAt=eventAt();return summary;}}
  if(s.autoAdvance&&s.miners.some(m=>m.active&&!m.listed&&m.tool!==null&&m.tool>=MINES[s.rank-1].tool)){s.mine=s.rank;s.mineLevel=unlockedMineLevel(s);}
 }}
 s.sector=Math.floor(s.blocks/SECTOR_BLOCKS);s.lastAt=now;
 if(summary.drops.length)s.events=[...summary.drops.map(name=>({kind:'drop',text:name+' encontrou sua expedição.',at:now})),...s.events].slice(0,30);
 return summary;
}
export function affordable(s,tool,quantity=1){return s.gold>=tool.cost*quantity&&tool.recipe.every(([id,n])=>(s.ores[id]||0)>=n*quantity);}
export function applyAction(s,a,now=Date.now(),{chestSeed,uniqueSettings}={}){
 if(typeof a.type==='string'&&a.type.startsWith('forest.'))return applyForestAction(s,a,now,chestSeed||a.key);
 if(typeof a.type==='string'&&a.type.startsWith('fishing.'))return applyFishingAction(s,a,now,chestSeed||a.key);
 migrateState(s);const passBefore={gold:s.gold,opened:s.chestLoot.opened,depth:s.unlockedDepth,miners:s.miners.length};
 const bad=(message)=>{throw new Error(message);};const miner=()=>{const m=s.miners.find(m=>m.id===a.id);if(!m||m.listed)bad('Minerador indisponível.');return m;};
 const assign=(id,slot)=>{
  if(!slotOwned(s,slot))bad('Este espaço ainda não foi comprado.');
  const m=id===null?null:s.miners.find(m=>m.id===id&&!m.listed);if(id!==null&&!m)bad('Minerador indisponível.');
  if(m){s.teamSlots=s.teamSlots.map(x=>x===id?null:x);if(m.tool===null){m.tool=0;m.toolItem=createToolItem(s,0);m.toolId=m.toolItem.id;}}
  s.teamSlots[slot]=id;const ids=new Set(s.teamSlots.filter(Boolean));for(const worker of s.miners)worker.active=ids.has(worker.id);
  if(m&&s.tutorial?.step==='equip'&&s.tutorial.minerId===m.id)s.tutorial.step='mine';
 };
 switch(a.type){
 case 'activateBoost':{activateBoost(s,a,now);break;}
 case 'tutorialStart':{startTutorial(s,now);break;}
 case 'tutorialNext':{tutorialNext(s,a,now);break;}
 case 'openChest':{const first=tutorialChest(s,a),receipt=openMinerChest(s,a,createMiner,chestSeed,now,{uniqueSettings,createToolItem});if(first&&receipt.miner)Object.assign(s.tutorial,{minerId:receipt.miner.id,step:'equip'});break;}
 case 'acknowledgeChest':{acknowledgeChest(s,a.id);break;}
 case 'unlockDepth':{payDepth(s,a,now);break;}
 case 'mine':{const id=Number(a.mine);if(!Number.isInteger(id)||id<1||id>s.rank)bad('Esta mina ainda não foi descoberta.');const level=a.level===undefined?unlockedMineLevel(s,id):a.level;if(!Number.isInteger(level)||level<1||level>unlockedMineLevel(s,id))bad('Este nível da mina ainda não foi descoberto.');if(!s.miners.some(m=>m.active&&!m.listed&&m.tool!==null&&m.tool>=MINES[id-1].tool))bad('Equipe uma picareta compatível antes de entrar.');s.mine=id;s.mineLevel=level;if(!atFrontier(s))s.autoAdvance=false;break;}
 case 'buySlot':{if(!['gold','lumita'].includes(a.currency))bad('Moeda inválida.');const offer=slotOffer(s,a.currency);if(!offer)bad('Todos os espaços desta moeda já foram comprados.');if(a.slot!==offer.slot)bad('A oferta deste espaço mudou. Atualize a equipe.');if(s[a.currency]<offer.price)bad('Saldo insuficiente para este espaço.');s[a.currency]-=offer.price;s[a.currency==='gold'?'goldSlots':'lumitaSlots']++;break;}
 case 'assign':{if(a.id!==null&&typeof a.id!=='string')bad('Minerador inválido.');assign(a.id,a.slot);break;}
 case 'active':{const m=miner(),current=s.teamSlots.indexOf(m.id);if(current>=0)assign(null,current);else{const slot=s.teamSlots.findIndex((id,index)=>!id&&slotOwned(s,index));if(slot<0)bad('Todos os espaços da equipe estão ocupados.');assign(m.id,slot);}break;}
 case 'equip':{const m=miner();if(a.toolId===null)releaseTool(s,m);else{const t=s.tools.find(t=>t.id===a.toolId);if(!t)bad('Picareta indisponível.');s.tools=s.tools.filter(x=>x.id!==t.id);releaseTool(s,m);m.tool=t.tier;m.toolId=t.id;m.toolItem=t;}m.progress=0;break;}
 case 'craft':{const tier=Number(a.tier),quantity=a.quantity===undefined?1:a.quantity;if(!Number.isSafeInteger(quantity)||quantity<1||quantity>100)bad('Escolha entre 1 e 100 picaretas.');if(!Number.isInteger(tier)||!TOOLS[tier])bad('Ferramenta inválida.');const t=TOOLS[tier];if(!recipeUnlocked(s,t))bad('Receita desconhecida. Minere pela primeira vez todos os materiais necessários para revelá-la.');if(!affordable(s,t,quantity))bad('Faltam Ouro ou minérios para esta quantidade.');s.gold-=t.cost*quantity;for(const[id,n]of t.recipe)s.ores[id]-=n*quantity;for(let i=0;i<quantity;i++)s.tools.push(createToolItem(s,tier));break;}
 case 'craftUnique':{const t=uniqueDefinition(a.recipeId);if(!uniqueUnlocked(s,t))bad('Encontre o cristal e minere os materiais desta receita para revelá-la.');if(!uniqueAffordable(s,t))bad('Faltam cristal, Ouro ou minérios.');s.gold-=t.cost;s.crystals[t.crystal]-=t.crystals;for(const[id,n]of t.recipe)s.ores[id]-=n;s.tools.push(createToolItem(s,t.tier,{uniqueId:t.id}));break;}
 case 'enchant':{applyEnchantment(s,a);break;}
 case 'hire':bad('Contratação desativada. Encontre mineradores em baús, nas minas ou no mercado.');break;
 case 'oreLock':{if(!Number.isInteger(a.ore)||!RESOURCES[a.ore-1]||typeof a.locked!=='boolean')bad('Material ou proteção inválida.');if(a.locked)s.lockedOres[a.ore]=true;else delete s.lockedOres[a.ore];break;}
 case 'sellAllOres':{sellOreItems(s,a.items,a.total);break;}
 case 'sellOre':{const id=Number(a.ore),quantity=Number(a.quantity);if(!RESOURCES[id-1]||!Number.isSafeInteger(quantity)||quantity<1||(s.ores[id]||0)<quantity)bad('Quantidade de minério indisponível.');sellOreItems(s,[{id,quantity}],RESOURCES[id-1].price*quantity);break;}
 case 'retire':{const m=miner();if(s.miners.filter(m=>!m.listed).length<=1)bad('Sua expedição precisa manter pelo menos um minerador disponível.');if(m.active)bad('Coloque o minerador na reserva antes de dispensar.');releaseTool(s,m);s.gold+=Math.floor(referenceValue(m)*.2);s.miners=s.miners.filter(x=>x.id!==m.id);break;}
 case 'settings':if(typeof a.autoUnlock==='boolean'){s.autoUnlock=a.autoUnlock;if(a.autoUnlock)s.autoAdvance=true;}if(typeof a.autoAdvance==='boolean')s.autoAdvance=a.autoAdvance;if(typeof a.reducedEffects==='boolean')s.reducedEffects=a.reducedEffects;break;
 case 'daily':{const d=Math.floor(now/86_400_000);if(s.lastDaily===d)bad('Suprimentos já coletados hoje.');s.lastDaily=d;s.gold+=100+Math.floor(s.rank*20);break;}
 default:bad('Ação desconhecida.');
 }
 const activity={};if(a.type==='craft')activity.crafted=a.quantity===undefined?1:a.quantity;if(a.type==='craftUnique')activity.crafted=1;if(s.miners.length>passBefore.miners)activity.hired=s.miners.length-passBefore.miners;if(a.type==='enchant')activity.enchanted=1;if(a.type==='sellOre'||a.type==='sellAllOres')activity.soldGold=s.gold-passBefore.gold;if(a.type==='openChest')activity.opened=s.chestLoot.opened-passBefore.opened;if(a.type==='unlockDepth')activity.unlocked=s.unlockedDepth-passBefore.depth;recordPassActivity(s,activity,now);return s;
}
export function makeSector(s){const {width:MINE_WIDTH,height:MINE_HEIGHT}=mineDimensions(s);const level=currentMineLevel(s),r=random(`${s.created}:${s.mine}:${level}:${s.sector}:scattered`),tiles=[],candidates=[];
 const reserved=new Set(Array.from({length:MAX_WORKERS},(_,i)=>{const p=minerSpawn(i,s);return `${p.x},${p.y}`;}));
 for(let y=0;y<MINE_HEIGHT;y++)for(let x=0;x<MINE_WIDTH;x++){
  const edge=x===0||x===MINE_WIDTH-1||y===0||y===MINE_HEIGHT-1;
  const tile={x,y,kind:edge?'wall':'floor',variant:Math.floor(r()*5)};tiles.push(tile);
  if(x>1&&x<MINE_WIDTH-2&&y>1&&y<MINE_HEIGHT-2&&!reserved.has(`${x},${y}`))candidates.push(tile);
 }
 // Shuffle individual positions across the whole mine. A one-tile gap keeps
 // deposits visually separate and leaves every rock reachable from the floor.
 // The seeded layout stays stable during synchronization and changes by sector.
 for(let i=candidates.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]];}
 const occupied=new Set(),deposits=[];
 for(const tile of candidates){
  if(r()>.6)continue;
  let nearby=false;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(occupied.has(`${tile.x+dx},${tile.y+dy}`))nearby=true;
  if(nearby)continue;
  tile.kind='rock';deposits.push(tile);occupied.add(`${tile.x},${tile.y}`);
 }
 // Independently shuffle resource types: density never creates spatial bands.
 for(let i=deposits.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[deposits[i],deposits[j]]=[deposits[j],deposits[i]];}
 const mine=mineAtLevel(s.mine,level),plan=depositPlan(s.mine,level,deposits.length);
 for(const [i,tile]of deposits.entries()){tile.kind=i<plan.ore?'ore':'rock';tile.deposit=i<plan.next?'next':i<plan.ore?'primary':'stone';tile.oreId=i<plan.next?mine.nextOreId:i<plan.ore?mine.oreId:1;}
 return tiles;
}
