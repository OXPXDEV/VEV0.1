import {createState,applyAction,candidates,availableSlots,slotOffer,affordable,recipeUnlocked,settle} from '../lib/game/engine.mjs';
import {TOOLS,RESOURCES} from '../lib/game/catalog.mjs';
import {unlockQuote} from '../lib/game/resource-progression.mjs';
import {depthPosition} from '../lib/game/balance.mjs';
import {unlockedMineLevel} from '../lib/game/mine-levels.mjs';
import {BALANCE_COST_MULTIPLIER} from '../lib/game/balance.mjs';
const HOUR=3600000;
export const effectiveHours=(milliseconds,onlineHours=4,visitHours=24)=>{const days=Math.floor(milliseconds/(visitHours*HOUR)),tail=milliseconds/HOUR-days*visitHours;return days*(onlineHours+Math.min(24,visitHours-onlineHours)*.25)+Math.min(tail,onlineHours)+Math.min(24,Math.max(0,tail-onlineHours))*.25;};
export function referenceProfile(seed,{onlineHours=4,visitHours=24}={}){const start=1700000000000+seed*1000,s=createState('reference-'+seed,'Referência',start);s.autoUnlock=true;s.autoAdvance=true;return {seed,start,now:start,nextReview:start,s,onlineHours,visitHours,stageHours:[],blockHours:[],blockStart:0};}
export function manageReference(s,now){
 const quote=unlockQuote(s),slots=availableSlots(s),keep={};
 for(const t of TOOLS)for(const[id,n]of t.recipe)keep[id]=Math.max(keep[id]||0,n*slots);
 for(const r of quote.requirements)keep[r.id]=(keep[r.id]||0)+r.quantity;
 for(const[id,n]of Object.entries(s.ores)){const amount=n-(keep[id]||0);if(amount>0)applyAction(s,{type:'sellOre',ore:Number(id),quantity:amount},now);}
 const expansion=slotOffer(s,'gold');if(expansion&&s.gold>=expansion.price*2)applyAction(s,{type:'buySlot',currency:'gold',slot:expansion.slot},now);
 for(const offer of candidates(s,now).sort((a,b)=>a.cost-b.cost)){const c=candidates(s,now).find(c=>c.id===offer.id);if(s.miners.length<availableSlots(s)&&!(s.hiredContracts||[]).includes(c.id)&&s.gold>=c.cost)applyAction(s,{type:'hire',id:c.id},now);}
 for(const m of s.miners)if(!m.active&&!m.listed&&s.miners.filter(m=>m.active).length<availableSlots(s))applyAction(s,{type:'active',id:m.id},now);
 const goal=Math.min(19,Math.max(1,Math.floor(s.rank/5)));
 for(const m of s.miners){if(!m.active||m.listed)continue;
  const best=s.tools.filter(t=>t.tier>(m.tool??-1)&&t.tier<=goal).sort((a,b)=>b.tier-a.tier)[0];
  if(best)applyAction(s,{type:'equip',id:m.id,toolId:best.id},now);
  else if(m.tool<goal&&recipeUnlocked(s,TOOLS[goal])&&affordable(s,TOOLS[goal])){applyAction(s,{type:'craft',tier:goal},now);applyAction(s,{type:'equip',id:m.id,toolId:s.tools.at(-1).id},now);}
 }
 let target=s.rank,level=unlockedMineLevel(s,s.rank);
 const undergeared=s.miners.filter(m=>m.active&&!m.listed&&m.tool<goal).length;
 if(undergeared||!unlockQuote(s).compatible){const needed=TOOLS[undergeared?goal:Math.floor((quote.mine-1)/5)],missing=needed.recipe.find(([id,n])=>(s.ores[id]||0)<n*Math.max(1,undergeared)||!s.minedOres[id]);
  if(missing){const source=RESOURCES[missing[0]-1].mineId;if(source&&source<=s.rank){target=source;level=unlockedMineLevel(s,target);}}
 }
 if(s.mine!==target||s.mineLevel!==level)applyAction(s,{type:'mine',mine:target,level},now);
 s.autoAdvance=target===s.rank&&level===unlockedMineLevel(s,s.rank);
}
export function runReferenceDepth(p,end){
 const max=p.start+1000*BALANCE_COST_MULTIPLIER*24*HOUR;let iterations=0;
 while(!p.s.expeditionComplete&&p.s.unlockedDepth<=end){
  if(p.now>max||iterations++>200000)throw Error('Reference stalled '+JSON.stringify({seed:p.seed,end,now:p.now,depth:p.s.unlockedDepth,gold:p.s.gold,mine:p.s.mine,quote:unlockQuote(p.s)}));
  const cycle=Math.floor((p.now-p.start)/(p.visitHours*HOUR)),day=p.start+cycle*p.visitHours*HOUR,online=p.now<day+p.onlineHours*HOUR-.01;
  p.s.onlineUntil=day+p.onlineHours*HOUR;
  if(online&&p.now+1>=p.nextReview){manageReference(p.s,p.now);p.nextReview=p.now+15*60000;}
  const until=online?Math.min(p.nextReview,day+p.onlineHours*HOUR):day+p.visitHours*HOUR;
  const summary=settle(p.s,Math.max(p.now+1,until),{rareDrops:false,stopAfterDepth:end});p.now=p.s.lastAt;
  for(const event of summary.unlocks)p.stageHours[event.depth-1]=effectiveHours(event.at-p.start,p.onlineHours,p.visitHours);
  if(!online&&p.now>=until-.01)p.nextReview=p.now;
 }
 return p;
}
export function runReferenceBlock(p,block){
 runReferenceDepth(p,Math.min(1000,block*30));
 const total=effectiveHours(p.now-p.start,p.onlineHours,p.visitHours);p.blockHours[block-1]=total-p.blockStart;p.blockStart=total;return p;
}
