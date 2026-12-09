import {RESOURCES,TOOLS,GOLD_LIMIT} from './catalog.mjs';
import {CRYSTALS,ESSENCES,UNIQUE_PICKAXES} from './relics.mjs';
import {MINER_APPEARANCES} from './miner-art.mjs';
import {CHEST_ITEMS} from './chests.mjs';
import {EXCLUSIVE_MINERS,EXCLUSIVE_PICKAXES} from './exclusives.mjs';
import {recordPassActivity} from './pass-activity.mjs';
import {applyAdminChange} from './admin-actions.mjs';
import {FOREST_ITEMS,FOREST_KINDS} from './forest-catalog.mjs';
import {grantForestItem} from './forest.mjs';
import {FISHING_ITEMS,FISHING_KINDS} from './fishing-catalog.mjs';
import {grantFishingItem} from './fishing.mjs';
export const SHOP_CATEGORIES=[['all','Todos'],['wood','Madeiras'],['lumberjack','Lenhadores'],['axe','Machados'],['forestMaterial','Materiais florestais'],['forestChest','Baús da Floresta'],['fish','Peixes'],['fisher','Pescadores'],['rod','Varas'],['fishingMaterial','Materiais de pesca'],['fishingChest','Baús de Pesca'],['bundle','Pacotes'],['chest','Baús'],['chestKey','Chaves'],['miner','Mineradores'],['tool','Picaretas'],['ore','Minérios'],['crystal','Cristais'],['essence','Essências'],['gold','Ouro']];
/** @type {Array<{key:string,kind:string,name:string,description:string,itemId?:string|number,skin?:number,tier?:number,uniqueId?:string,exclusiveId?:string,ore?:number,family?:string}>} */
export const SHOP_ITEMS=[
 ...FOREST_ITEMS,
 ...FISHING_ITEMS,
 ...RESOURCES.map(x=>({key:`ore:${x.id}`,kind:'ore',itemId:x.id,name:x.ore,description:'Material para sua expedição.',ore:x.id})),
 ...MINER_APPEARANCES.map(x=>({key:`miner:${x.id}`,kind:'miner',skin:x.id,name:x.name,description:EXCLUSIVE_MINERS.find(e=>e.skin===x.id)?.description||'Minerador com atributos e passiva sorteados.'})),
 ...TOOLS.map((x,tier)=>({key:`tool:${tier}`,kind:'tool',tier,name:x.name,description:`${x.power} de força.`})),
 ...UNIQUE_PICKAXES.map(x=>({key:`unique:${x.id}`,kind:'tool',tier:x.tier,uniqueId:x.id,name:x.name,description:'Picareta única com passiva de cristal.'})),
 ...EXCLUSIVE_PICKAXES.map(x=>({key:`exclusive:${x.id}`,kind:'tool',exclusiveId:x.id,name:x.name,description:x.description})),
 ...CRYSTALS.map(x=>({key:`crystal:${x.id}`,kind:'crystal',itemId:x.id,name:x.name,description:'Ingrediente para forjar picaretas únicas.'})),
 ...ESSENCES.map(x=>({key:`essence:${x.id}`,kind:'essence',itemId:x.id,name:x.name,description:x.passive})),
 ...CHEST_ITEMS.map(x=>({key:`${x.kind}:${x.id}`,kind:x.kind,itemId:x.id,family:x.family,name:x.name,description:x.family==='unique'?'Oito exclusivos, Ouro, chaves e baús. Abre sem chave.':x.kind==='chest'?'Use a chave do mesmo tipo.':'Abre o baú correspondente.'})),
 {key:'gold',kind:'gold',name:'Ouro',description:'Saldo de Ouro para sua expedição.'},
];
export const shopItem=key=>SHOP_ITEMS.find(x=>x.key===key);
const integer=(n,min,max,label)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(`${label}: use um inteiro entre ${min} e ${max}.`);return n;};
const itemLimit=kind=>['miner','fisher','lumberjack'].includes(kind)?20:['tool','rod','axe'].includes(kind)?100:kind==='gold'?1e12:1000000;
export function validateShopReward(input){
 const def=shopItem(input?.catalogKey);if(!def)throw Error('Escolha um item do catálogo.');
 const reward={catalogKey:def.key,quantity:integer(input.quantity,1,itemLimit(def.kind),'Quantidade do item')};
 if(['miner','fisher','lumberjack'].includes(def.kind))Object.assign(reward,{rarity:integer(input.rarity??0,0,5,'Raridade'),level:integer(input.level??1,1,20,'Nível'),passive:integer(input.passive??-1,-1,5,'Passiva')});
 if(def.kind==='tool')Object.assign(reward,{slots:integer(input.slots??0,0,3,'Slots')});return reward;
}
export const shopOfferItems=offer=>offer.kind==='bundle'?offer.item.bundle:[{...offer.item,quantity:offer.quantity}];
export const shopOfferContains=(offer,key)=>shopOfferItems(offer).some(x=>x.catalogKey===key);
const coverPath=/^\/api\/shop-covers\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/;
export function validateShopCover(value){if(value===undefined||value===null||value==='')return '';if(typeof value!=='string'||!coverPath.test(value))throw Error('Envie a capa pelo upload do painel.');return value;}
export function validateShopOffer(input){
 if(input?.mode&&!['single','bundle'].includes(input.mode))throw Error('Tipo de oferta inválido.');
 const bundle=input?.mode==='bundle'||!input?.mode&&input?.kind==='bundle';
 let rewards;if(bundle){if(!Array.isArray(input.items)||input.items.length<2||input.items.length>20)throw Error('O pacote deve conter de 2 a 20 itens.');rewards=input.items.map(validateShopReward);}else rewards=[validateShopReward(input)];
 const definition=shopItem(rewards[0].catalogKey);
 const title=typeof input.title==='string'?input.title.trim():'';if(title.length<2||title.length>80)throw Error('Nome da oferta deve ter entre 2 e 80 caracteres.');
 const description=typeof input.description==='string'?input.description.trim():'';if(description.length>300)throw Error('Descrição muito longa.');
 const quantity=bundle?1:rewards[0].quantity,price=integer(input.price,1,1e12,'Preço');
 if(!['gold','lumita'].includes(input.currency))throw Error('Moeda inválida.');if(rewards.some(x=>x.catalogKey==='chest:unique-chest')&&input.currency!=='lumita')throw Error('O Baú Único só pode ser vendido por Lumita, inclusive dentro de pacotes.');
 const stock=integer(input.stock,-1,1000000,'Estoque');if(stock<-1)throw Error('Estoque inválido.');
 const {quantity:ignored,...single}=rewards[0],cover=validateShopCover(input.cover),item=bundle?{bundle:rewards,...(cover?{cover}:{})}:{...single,...(cover?{cover}:{})};
 if(typeof input.active!=='boolean'||typeof input.featured!=='boolean')throw Error('Situação inválida.');
 const offer={title,description,kind:bundle?'bundle':definition.kind,item,quantity,price,currency:input.currency,stock,active:input.active?1:0,featured:input.featured?1:0,sort:integer(input.sort??0,0,9999,'Ordem')};
 if(bundle&&shopPurchaseLimit({...offer,stock:-1})<1)throw Error('As quantidades do pacote ultrapassam o limite de entrega.');return offer;
}
export function shopPurchaseLimit(offer){
 if(offer.kind!=='bundle')return Math.max(0,Math.min(100,Math.floor(itemLimit(offer.kind)/offer.quantity),offer.stock<0?100:offer.stock));
 const totals=new Map();for(const r of offer.item.bundle){const kind=shopItem(r.catalogKey)?.kind;if(!kind)return 0;const key=['miner','tool','fisher','rod','lumberjack','axe'].includes(kind)?kind:r.catalogKey,old=totals.get(key)||{kind,quantity:0};totals.set(key,{kind,quantity:old.quantity+r.quantity});}
 return Math.max(0,Math.min(100,offer.stock<0?100:offer.stock,...Array.from(totals.values(),x=>Math.floor(itemLimit(x.kind)/x.quantity))));
}
export function quoteShopPurchase(state,offer,packs){
 integer(packs,1,shopPurchaseLimit(offer),'Pacotes');if(!offer.active||offer.archived)throw Error('Esta oferta está indisponível.');if(state.adminSuspended)throw Error('Expedição suspensa.');
 if(state.tutorial&&state.tutorial.step!=='done'&&!state.tutorial.minerId)throw Error('Abra primeiro o baú gratuito do tutorial.');const price=offer.price*packs;if(!Number.isSafeInteger(price)||price>GOLD_LIMIT)throw Error('Total inválido.');if(state[offer.currency]<price)throw Error('Saldo insuficiente.');return {packs,units:shopOfferItems(offer).reduce((sum,x)=>sum+x.quantity,0)*packs,total:price,currency:offer.currency};
}
export function grantShopPurchase(state,offer,packs,seed,now){
 const q=quoteShopPurchase(state,offer,packs);
 if(offer.kind==='bundle'){
  let next=structuredClone(state);next[q.currency]-=q.total;const items=[];
  for(const [index,reward] of offer.item.bundle.entries()){const grant=grantCatalogItems(next,{...reward,quantity:reward.quantity*packs},`${seed}:bundle:${index}`,now);next=grant.state;items.push(grant.delivered);}
  return {state:next,quote:q,delivered:{kind:'bundle',name:offer.title,quantity:q.units,items}};
 }
 const def=shopItem(offer.item?.catalogKey);if(!def||def.kind!==offer.kind)throw Error('Oferta inválida.');
 const charged=structuredClone(state);charged[q.currency]-=q.total;return {...grantCatalogItems(charged,{...offer.item,quantity:q.units},seed,now),quote:q};
}
export function grantCatalogItems(state,reward,seed,now,quote=null){
 const def=shopItem(reward.catalogKey);if(!def)throw Error('Recompensa inválida.');
 const validated=validateShopOffer({...reward,title:'Recompensa',description:'',price:1,currency:'lumita',stock:-1,active:true,featured:false,sort:0}),offer={item:validated.item},q=quote||{units:validated.quantity};
 const charged=structuredClone(state);let next;
 const context={target:'shop',actor:'shop',seed,now};
 if(FOREST_KINDS.includes(def.kind)){next=grantForestItem(charged,def.kind,def.itemId,q.units,{seed,now,rarity:offer.item.rarity??0,level:offer.item.level??1,passive:offer.item.passive??-1});}
 else if(FISHING_KINDS.includes(def.kind)){next=grantFishingItem(charged,def.kind,def.itemId,q.units,{seed,now,rarity:offer.item.rarity??0,level:offer.item.level??1,passive:offer.item.passive??-1});}
 else if(def.kind==='gold'){if(charged.gold+q.units>GOLD_LIMIT)throw Error('Limite de Ouro atingido.');charged.gold+=q.units;next=charged;}
 else if(def.kind==='miner')next=applyAdminChange(charged,{type:'grantMiner',skin:def.skin,rarity:offer.item.rarity,level:offer.item.level,passive:offer.item.passive,quantity:q.units},context);
 else if(def.kind==='tool')next=applyAdminChange(charged,{type:'grantTool',tier:def.tier,uniqueId:def.uniqueId,exclusiveId:def.exclusiveId,slots:offer.item.slots,quantity:q.units},context);
 else next=applyAdminChange(charged,{type:'stock',kind:def.kind,itemId:def.itemId,mode:'add',quantity:q.units},context);
 if(def.kind==='miner')recordPassActivity(next,{hired:q.units},now);
 const oldMiners=new Set(state.miners.map(x=>x.id)),oldTools=new Set(state.tools.map(x=>x.id));
 return {state:next,quote:q,delivered:{kind:def.kind,name:def.name,catalogKey:def.key,itemId:def.itemId,quantity:q.units,...(def.kind==='miner'?{miners:next.miners.filter(x=>!oldMiners.has(x.id))}:{}),...(def.kind==='tool'?{tools:next.tools.filter(x=>!oldTools.has(x.id))}:{})}};
}
