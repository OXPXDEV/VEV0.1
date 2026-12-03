import test from 'node:test';
import assert from 'node:assert/strict';
import {CRYSTALS,ESSENCES,UNIQUE_PICKAXES,uniqueUnlocked,toolDefinition,toolBonuses,normalizeTool,rollRelicDrop,CRYSTAL_CHANCE,enchantCost} from '../lib/game/relics.mjs';
import {createState,createToolItem,addOre,applyAction,migrateState,settle,rates,ownedTools,createMiner} from '../lib/game/engine.mjs';
import {reserveMarketTools,receiveMarketTools,toolStock} from '../lib/game/market.mjs';
import {inventorySlots} from '../lib/game/inventory.mjs';

const fixture=(id='relic-test')=>{const s=createState(id,'Relics',1);s.gold=100000;addOre(s,1,1000);return s;};
const itemWithThreeSlots=s=>{let item;do{item=createToolItem(s,0);}while(item.slots!==3);s.tools.push(item);return item;};

test('12 rare crystals each have 12 distinct unique pickaxes and 24 essences have distinct passives',()=>{
 assert.equal(CRYSTALS.length,12);assert.equal(UNIQUE_PICKAXES.length,144);assert.equal(new Set(UNIQUE_PICKAXES.map(t=>t.id)).size,144);
 for(const c of CRYSTALS){assert.equal(UNIQUE_PICKAXES.filter(t=>t.crystal===c.id).length,12);assert.equal(c.chance,CRYSTAL_CHANCE/12);}
 assert.equal(ESSENCES.length,24);assert.equal(new Set(ESSENCES.map(e=>e.effect)).size,24);
 for(let r=1;r<6;r++){assert.ok(ESSENCES[r*4].chance>ESSENCES[(r-1)*4].chance);assert.ok(ESSENCES[r*4].bonus>ESSENCES[(r-1)*4].bonus);}
});

test('every forged tool rolls one to three persistent slots without rerolling on migration',()=>{
 const s=fixture(),counts=[0,0,0];for(let i=0;i<5000;i++){const t=createToolItem(s,i%20);counts[t.slots-1]++;s.tools.push(t);}
 assert.ok(counts[0]>3000&&counts[0]<3500);assert.ok(counts[1]>1000&&counts[1]<1450);assert.ok(counts[2]>350&&counts[2]<650);
 const before=s.tools.map(t=>t.slots);migrateState(s);assert.deepEqual(s.tools.map(t=>t.slots),before);
 const legacy=fixture();legacy.schema=4;delete legacy.miners[0].toolItem;legacy.tools=[{id:'legacy-relic',tier:0}];migrateState(legacy);const saved=JSON.stringify(legacy);migrateState(legacy);assert.equal(JSON.stringify(legacy),saved);assert.ok(legacy.miners[0].toolItem.slots>=1);
});

test('unique forging requires a found crystal and charges one full recipe, preserving discovery after use',()=>{
 const s=fixture(),t=UNIQUE_PICKAXES[0];assert.equal(uniqueUnlocked(s,t),false);const before=JSON.stringify(s);assert.throws(()=>applyAction(s,{type:'craftUnique',recipeId:t.id},2));assert.equal(JSON.stringify(s),before);
 s.crystals[t.crystal]=1;s.foundCrystals[t.crystal]=true;const gold=s.gold,stone=s.ores[1];applyAction(s,{type:'craftUnique',recipeId:t.id},2);
 assert.equal(s.crystals[t.crystal],0);assert.equal(s.gold,gold-t.cost);assert.equal(s.ores[1],stone-t.recipe[0][1]);assert.equal(uniqueUnlocked(s,t),true);assert.equal(s.tools.at(-1).uniqueId,t.id);assert.ok(s.tools.at(-1).slots>=1&&s.tools.at(-1).slots<=3);
});

test('enchantments survive equip, unequip, player trade and repeated saves with exact item identity',()=>{
 const s=fixture(),item=itemWithThreeSlots(s),e=ESSENCES[23];item.uniqueId=UNIQUE_PICKAXES[0].id;s.essences[e.id]=2;
 applyAction(s,{type:'enchant',toolId:item.id,slot:2,essence:e.id},2);assert.equal(s.lastEnchantment.success,true);const enchanted=structuredClone(item);
 applyAction(s,{type:'equip',id:s.miners[0].id,toolId:item.id},2);assert.deepEqual(s.miners[0].toolItem,enchanted);
 applyAction(s,{type:'equip',id:s.miners[0].id,toolId:null},2);assert.deepEqual(s.tools.find(t=>t.id===item.id),enchanted);
 const lot=reserveMarketTools(s,0,1,item.id),buyer=fixture('relic-buyer');receiveMarketTools(buyer,lot,1);assert.deepEqual(buyer.tools[0],enchanted);
 migrateState(buyer);assert.deepEqual(buyer.tools[0],enchanted);assert.equal(s.tools.some(t=>t.id===item.id),false);
});

test('failed replacement consumes one essence and Gold but preserves the previous enchantment',()=>{
 let checked=false;for(let i=0;i<30&&!checked;i++){
  const s=fixture(`failure-${i}`),item=itemWithThreeSlots(s),e=ESSENCES[0];item.enchantments=[{slot:0,essence:ESSENCES[23].id}];s.essences[e.id]=1;const gold=s.gold,prior=structuredClone(item.enchantments);
  applyAction(s,{type:'enchant',toolId:item.id,slot:0,essence:e.id},2);
  if(!s.lastEnchantment.success){checked=true;assert.deepEqual(item.enchantments,prior);assert.equal(s.essences[e.id],0);assert.equal(s.gold,gold-enchantCost(item,e));}
 }
 assert.ok(checked);
});

test('invalid slots, unavailable essence, duplicate passives and escrowed tools cannot be enchanted',()=>{
 for(const change of[{slot:-1},{slot:3},{slot:1.5},{essence:'missing'},{toolId:'not-owned'}]){
  const s=fixture(),item=itemWithThreeSlots(s);s.essences.origem=2;const before=JSON.stringify(s);assert.throws(()=>applyAction(s,{type:'enchant',toolId:item.id,slot:0,essence:'origem',...change},2));assert.equal(JSON.stringify(s),before);
 }
 const s=fixture(),item=itemWithThreeSlots(s);s.essences.origem=2;applyAction(s,{type:'enchant',toolId:item.id,slot:0,essence:'origem'},2);assert.throws(()=>applyAction(s,{type:'enchant',toolId:item.id,slot:1,essence:'origem'},2),/já está/);
 reserveMarketTools(s,0,1,item.id);assert.throws(()=>applyAction(s,{type:'enchant',toolId:item.id,slot:0,essence:'origem'},2),/indisponível/);
});

test('all 24 essence effects affect their documented context and bonuses stay capped',()=>{
 for(const e of ESSENCES){const mine=e.effect==='frozen'?51:e.effect==='volcanic'?61:e.effect==='crystal'?31:e.effect==='deep'?75:1;
  const b=toolBonuses({tier:0,slots:1,enchantments:[{slot:0,essence:e.id}]},{mine,offline:true,count:5});assert.ok(Object.values(b).some(v=>v>0),e.id);
 }
 const s=fixture(),baseline=rates(s)[0].seconds,item=s.miners[0].toolItem;item.enchantments=[{slot:0,essence:'potencia'}];assert.ok(rates(s)[0].seconds<baseline);
});

test('rare drops are available in any mine and keep the advertised aggregate frequency',()=>{
 const a=fixture('drop-distribution'),b=structuredClone(a);b.mine=100;const counts={crystal:0,essence:0,tool:0};
 for(let i=0;i<100000;i++){
  const first=rollRelicDrop(a,i),last=rollRelicDrop(b,i);assert.deepEqual(first.filter(x=>x.kind!=='tool'),last.filter(x=>x.kind!=='tool'));
  for(const d of first)counts[d.kind]++;
 }
 assert.ok(counts.crystal>=20&&counts.crystal<=70);assert.ok(counts.essence>=11000&&counts.essence<=13000);assert.ok(counts.tool>=20&&counts.tool<=85);
});

test('relic drops, enchanted XP, offline bonuses and materials are invariant to settlement frequency',()=>{
 const a=fixture('segmented-relics');a.autoAdvance=false;a.rank=100;a.onlineUntil=3600001;
 const item=a.miners[0].toolItem;item.slots=3;item.enchantments=[{slot:0,essence:'cronista'},{slot:1,essence:'potencia'},{slot:2,essence:'abundancia'}];
 const b=structuredClone(a);settle(a,10800001);for(let now=60001;now<=10800001;now+=60000)settle(b,now);
 for(const key of['ores','crystals','essences','relicIndex','tools'])assert.deepEqual(a[key],b[key],key);
 assert.ok(Math.abs(a.miners[0].xp-b.miners[0].xp)<1e-6);
 const cap=fixture('offline-relics');cap.lastAt=0;cap.onlineUntil=0;settle(cap,86400000);assert.equal(cap.relicIndex,360);const drops=JSON.stringify([cap.crystals,cap.essences]);settle(cap,172800000);assert.equal(cap.relicIndex,360);assert.equal(JSON.stringify([cap.crystals,cap.essences]),drops);
});

test('slots and enchantments split inventory and market stacks without losing any item',()=>{
 const s=fixture();s.tools=[normalizeTool({id:'slot-a',tier:0,slots:1}),normalizeTool({id:'slot-b',tier:0,slots:2}),normalizeTool({id:'slot-c',tier:0,slots:2})];
 const stacks=inventorySlots(s,'tools').filter(t=>!t.items[0].equippedBy);assert.deepEqual(stacks.map(t=>t.quantity),[1,2]);assert.equal(toolStock(s).length,2);
 const lot=reserveMarketTools(s,0,2,'slot-b');assert.deepEqual(lot.tools.map(t=>t.id),['slot-b','slot-c']);assert.deepEqual(s.tools.map(t=>t.id),['slot-a']);
});
