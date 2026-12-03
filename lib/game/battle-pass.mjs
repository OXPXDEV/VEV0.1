import {defaultPassMissions,MISSION_PACK_VERSION} from './pass-missions.mjs';
import {PASS_DAY,passMonth,PASS_METRICS,missionCount,missionClaimKey,passReset} from './pass-activity.mjs';
import {validateShopOffer,grantCatalogItems,shopItem} from './shop.mjs';
import {GOLD_LIMIT} from './catalog.mjs';
const int=(n,min,max,label)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(`${label}: use um inteiro entre ${min} e ${max}.`);return n;};
const text=(value,min,max,label)=>{if(typeof value!=='string'||value.trim().length<min||value.trim().length>max)throw Error(`${label} inválido.`);return value.trim();};
export function validatePassReward(reward){
 if(reward?.catalogKey==='lumita')return {catalogKey:'lumita',quantity:int(reward.quantity,1,10000,'Lumita')};
 const v=validateShopOffer({...reward,title:'Recompensa do passe',description:'',price:1,currency:'lumita',stock:-1,active:true,featured:false,sort:0});return {...v.item,quantity:v.quantity};
}
export const passRewardName=reward=>reward.catalogKey==='lumita'?'Lumita':shopItem(reward.catalogKey)?.name||'Item';
export function validatePassConfig(input){
 const id=text(input?.id,3,80,'Identificador');if(!/^[a-zA-Z0-9-]+$/.test(id))throw Error('Identificador da temporada inválido.');
 const name=text(input.name,3,80,'Nome'),description=text(input.description,0,300,'Descrição'),startsAt=int(input.startsAt,1,8e15,'Início'),endsAt=int(input.endsAt,startsAt+3600000,startsAt+366*PASS_DAY,'Fim');
 if(!['gold','lumita'].includes(input.currency))throw Error('Moeda do VIP inválida.');
 const vipPrice=int(input.vipPrice,1,1e12,'Preço VIP'),xpPerLevel=int(input.xpPerLevel,10,10000,'Pontos por nível');
 if(!Array.isArray(input.rewards)||input.rewards.length<1||input.rewards.length>100)throw Error('Crie entre 1 e 100 níveis.');
 const rewards=input.rewards.map((r,index)=>({level:index+1,free:validatePassReward(r.free),vip:validatePassReward(r.vip)}));
 if(!Array.isArray(input.missions)||input.missions.length<1||input.missions.length>40)throw Error('Crie entre 1 e 40 missões.');
 const ids=new Set();const missions=input.missions.map(m=>{const id=text(m.id,3,80,'ID da missão');if(!/^[a-zA-Z0-9-]+$/.test(id)||ids.has(id))throw Error('Cada missão precisa de um ID único.');ids.add(id);if(!['daily','weekly','monthly','season'].includes(m.period)||!PASS_METRICS.some(x=>x[0]===m.metric))throw Error('Período ou objetivo inválido.');return {id,name:text(m.name,3,100,'Nome da missão'),period:m.period,metric:m.metric,target:int(m.target,1,1e12,'Meta'),xp:int(m.xp,1,10000,'Pontos da missão'),...(m.legacySeason?{legacySeason:true}:{})};});
 return {missionPackVersion:MISSION_PACK_VERSION,missionPackAt:int(input.missionPackAt??startsAt,1,8e15,'Atualização das missões'),id,name,description,startsAt,endsAt,vipPrice,currency:input.currency,xpPerLevel,rewards,missions};
}
const reward=(catalogKey,quantity,extra={})=>({catalogKey,quantity,...extra});
export function defaultBattlePass(now=Date.now()){
 const startsAt=now;
 return validatePassConfig({id:'first-expedition',name:'Legado das Profundezas',description:'Trinta passos, grandes descobertas. Complete missões e escreva sua história na montanha.',startsAt,endsAt:startsAt+30*PASS_DAY,vipPrice:1500,currency:'lumita',xpPerLevel:100,
  rewards:Array.from({length:30},(_,i)=>{const level=i+1,free=[reward('gold',150+level*25),reward('chestKey:expedition-key',2),reward('ore:1',200+level*10),reward('essence:firmeza',2),reward('chest:expedition-chest',1)][i%5],vip=[reward('gold',500+level*60),reward('chestKey:expedition-key',5),reward('chest:ore-chest',2),reward('essence:ritmo',4),reward('chest:expedition-chest',3)][i%5];
   return {level,free:level===15?reward('chestKey:lurita-key',1):level===30?reward('chest:lurita-chest',1):free,vip:level===10?reward('miner:42',1,{rarity:2,level:1,passive:-1}):level===20?reward('crystal:brasa',1):level===25?reward('miner:48',1,{rarity:3,level:1,passive:-1}):level===30?reward('chest:unique-chest',1):vip};}),
  missions:defaultPassMissions()});}
export const newPassProgress=()=>({xp:0,vip:false,missions:[],rewards:[]});
export function passView(state,config,progress,now){
 const level=Math.min(config.rewards.length,Math.floor(progress.xp/config.xpPerLevel));
 return {config,progress,level,points:level===config.rewards.length?config.xpPerLevel:progress.xp%config.xpPerLevel,active:now>=config.startsAt&&now<config.endsAt,claimable:now>=config.startsAt&&now<config.endsAt+7*PASS_DAY,
  missions:config.missions.map(m=>{const count=missionCount(state,config,m,now),key=missionClaimKey(m,now),claimed=progress.missions.includes(key)||!!(m.legacySeason&&passMonth(now)===passMonth(config.missionPackAt)&&progress.missions.includes(`${m.id}:season`));return {...m,count,key,claimed,ready:count>=m.target&&!claimed,resetsAt:m.period==='season'?config.endsAt:Math.min(config.endsAt,passReset(m.period,now))};})};
}
export function applyPassOperation(state,config,original,action,seed,now){
 let next=structuredClone(state),progress=structuredClone(original);const view=passView(next,config,progress,now);if(next.adminSuspended)throw Error('Expedição suspensa.');let delivered=[];
 if(action.type==='passVip'){
  if(!view.active)throw Error('O VIP só pode ser ativado durante a temporada.');if(progress.vip)throw Error('Você já tem o VIP desta temporada.');if(next[config.currency]<config.vipPrice)throw Error('Saldo insuficiente.');next[config.currency]-=config.vipPrice;progress.vip=true;
 }else if(action.type==='passMission'){
  if(!view.active)throw Error('Esta temporada não está ativa.');const mission=view.missions.find(x=>x.id===action.id);if(!mission||!mission.ready)throw Error('Missão incompleta ou pontos já resgatados neste período.');progress.missions.push(mission.key);progress.xp=int(progress.xp+mission.xp,0,1e9,'Pontos');
 }else if(action.type==='passReward'||action.type==='passClaimAll'){
  if(!view.claimable)throw Error('O prazo de resgate desta temporada terminou.');
  const targets=action.type==='passClaimAll'?config.rewards.flatMap(r=>['free','vip'].map(track=>({level:r.level,track}))).filter(x=>x.level<=view.level&&(x.track==='free'||progress.vip)&&!progress.rewards.includes(`${x.track}:${x.level}`)):[{level:action.level,track:action.track}];
  if(!targets.length)throw Error('Não há recompensas disponíveis para resgatar.');
  for(const target of targets){const tier=config.rewards.find(x=>x.level===target.level),key=`${target.track}:${target.level}`;if(!tier||!['free','vip'].includes(target.track)||target.level>view.level||target.track==='vip'&&!progress.vip||progress.rewards.includes(key))throw Error('Recompensa indisponível ou já recebida.');const prize=tier[target.track];
   if(prize.catalogKey==='lumita'){if(next.lumita+prize.quantity>GOLD_LIMIT)throw Error('Limite de Lumita atingido.');next.lumita+=prize.quantity;delivered.push({kind:'lumita',name:'Lumita',quantity:prize.quantity});}
   else{const grant=grantCatalogItems(next,prize,`${seed}:${key}`,now);next=grant.state;delivered.push(grant.delivered);}progress.rewards.push(key);
  }
 }else throw Error('Operação do passe inválida.');
 return {state:next,progress,delivered};
}

export function passDeliveryTarget(delivered){const item=delivered?.find(x=>!['gold','lumita'].includes(x.kind));if(!item)return null;const category={miner:'miners',tool:'tools',ore:'ores',crystal:'crystals',essence:'essences',chest:'chests',chestKey:'chests'}[item.kind],id=item.kind==='miner'?item.miners[0].id:item.kind==='tool'?item.tools[0].id:item.kind==='ore'?'ore-'+item.itemId:item.kind==='crystal'?'crystal-'+item.itemId:item.kind==='essence'?'essence-'+item.itemId:item.itemId;return {category,id};}
