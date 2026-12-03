import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,createMiner,applyAction,effectiveStats,rates} from '../lib/game/engine.mjs';
import {DEFAULT_UNIQUE_CHEST,UNIQUE_REWARDS,validateUniqueSettings,uniqueRewardOdds} from '../lib/game/unique-chest.mjs';
import {EXCLUSIVE_MINERS,EXCLUSIVE_PICKAXES} from '../lib/game/exclusives.mjs';
import {toolDefinition,toolBonuses,ESSENCES,toolStackKey} from '../lib/game/relics.mjs';
import {reserveMarketTools,receiveMarketTools} from '../lib/game/market.mjs';
import {settleChests,acknowledgeChest} from '../lib/game/chests.mjs';
import {MINER_APPEARANCES,minerFrame} from '../lib/game/miner-art.mjs';
const fixture=()=>{const s=createState('unique-test','Teste',1000);s.chestLoot.uniqueChests=3;return s;};
const force=id=>({...structuredClone(DEFAULT_UNIQUE_CHEST),weights:Object.fromEntries(UNIQUE_REWARDS.map(x=>[x.id,x.id===id?100:0])),version:7});
function open(s,id,config=force(id)){applyAction(s,{type:'openChest',family:'unique',key:'unique-opening-001'},2000,{chestSeed:'trusted:'+id,uniqueSettings:config});return s.chestLoot.pending;}
test('four exclusive miners and four tools are actual rewards with existing and exclusive passives',()=>{
 assert.equal(EXCLUSIVE_MINERS.length,4);assert.equal(EXCLUSIVE_PICKAXES.length,4);
 for(const def of EXCLUSIVE_MINERS){const s=fixture(),r=open(s,def.id),m=r.miner;assert.equal(m.exclusiveId,def.id);assert.equal(m.skin,def.skin);assert.equal(m.level,1);assert.equal(m.xp,0);assert.equal(m.active,false);assert.ok(m.passive>=0&&m.passive<6);assert.equal(s.miners.at(-1).id,m.id);assert.equal(s.chestLoot.uniqueChests,2);assert.equal(s.chestLoot.keys,0);assert.equal(r.settingsVersion,7);
  const plain={...m,exclusiveId:undefined},a=effectiveStats(m),b=effectiveStats(plain);if(def.strength)assert.ok(a.strength>b.strength);if(def.speed)assert.ok(a.speed>b.speed);if(def.efficiency)assert.ok(a.efficiency>b.efficiency);
 }
 for(const rank of [1,31,100])for(const def of EXCLUSIVE_PICKAXES){const s=fixture();s.rank=rank;const r=open(s,def.id),t=r.prize.tool;assert.equal(t.exclusiveId,def.id);assert.equal(toolDefinition(t).name,def.name);assert.ok(t.slots>=1&&t.slots<=3);assert.equal(t.enchantments.length,1);assert.ok(ESSENCES.some(e=>e.id===t.enchantments[0].essence));assert.ok(t.tier<=Math.floor((rank-1)/5));const b=toolBonuses(t),plain=toolBonuses({...t,exclusiveId:undefined});assert.ok(b[def.effect]>plain[def.effect]);assert.equal(s.tools[0].id,t.id);}
});
test('configured gold, exact key family and chest amounts are enforced and credited once',()=>{
 for(const [id,kind,field]of [['gold','gold','gold'],['keys','chestKey','luritaKeys'],['chests','chest','luritaChests']]){
  const s=fixture(),c=force(id);c[id]={...c[id],min:7,max:7,...(id==='keys'?{itemId:'lurita-key'}:id==='chests'?{itemId:'lurita-chest'}:{})};const before=s.gold,r=open(s,id,c);assert.equal(r.prize.kind,kind);assert.equal(r.prize.quantity,7);assert.equal(id==='gold'?s.gold-before:s.chestLoot[field],7);
  const snapshot=structuredClone(s);applyAction(s,{type:'openChest',family:'unique',key:r.id},3000,{chestSeed:'reroll',uniqueSettings:force('auron')});assert.deepEqual(s,snapshot);
  const loaded=JSON.parse(JSON.stringify(s));acknowledgeChest(loaded,r.id);assert.deepEqual(loaded.chestLoot.last,r);assert.equal(loaded.chestLoot.uniqueChests,2);
 }
});
test('bad settings and full balances leave the original reward and chest untouched',()=>{
 const s=fixture(),before=structuredClone(s);const invalid=[{...force('gold'),gold:{min:5,max:4}},{...force('keys'),keys:{itemId:'fake',min:1,max:2}},{...force('chests'),chests:{itemId:'unique-chest',min:1,max:1}},{...force('gold'),weights:Object.fromEntries(UNIQUE_REWARDS.map(x=>[x.id,0]))}];
 for(const c of invalid){assert.throws(()=>open(s,'gold',c));assert.deepEqual(s,before);}assert.throws(()=>validateUniqueSettings({...force('gold'),gold:{min:'1',max:2}}));
 const full=fixture();full.gold=8e15;const snapshot=structuredClone(full);assert.throws(()=>open(full,'gold'));assert.deepEqual(full,snapshot);
});
test('unique items retain identity, extra passive and enchantments through market escrow',()=>{
 const s=fixture(),r=open(s,'obsidian-sun'),item=r.prize.tool,buyer=createState('buyer','Buyer',1000);const lot=reserveMarketTools(s,item.tier,1,item.id);receiveMarketTools(buyer,lot,1);assert.deepEqual(buyer.tools[0],item);assert.notEqual(toolStackKey(item),toolStackKey({...item,exclusiveId:undefined}));assert.equal(toolDefinition(buyer.tools[0]).exclusivePassive.id,'obsidian-sun');
});
test('exclusive miners increase real XP/stone rates and never appear in ordinary random contracts',()=>{
 for(const id of ['vexa','brakk','nix']){const s=fixture(),r=open(s,id),m=s.miners.at(-1);applyAction(s,{type:'assign',slot:0,id:m.id});const rate=rates(s)[0];if(id==='brakk')assert.ok(rate.bonuses.stone>=.15);else assert.ok(rate.xpRate>1);assert.equal(r.miner.exclusiveId,id);}
 for(let i=0;i<2000;i++)assert.ok(createMiner('regular:'+i).skin<90);
 assert.equal(MINER_APPEARANCES.length,94);for(const def of EXCLUSIVE_MINERS)for(let frame=0;frame<4;frame++){const rect=minerFrame(def.skin,frame,1254,1254);assert.equal(rect.width,313.5);assert.equal(rect.height,313.5);assert.equal(rect.x,frame*313.5);}
 const s=fixture();settleChests(s,60000,{});assert.equal(s.chestLoot.uniqueChests,3);
});
test('default reward chances sum to 100% and expose all eleven reward outcomes',()=>{
 const odds=uniqueRewardOdds();assert.equal(odds.length,11);assert.ok(Math.abs(odds.reduce((n,x)=>n+x.chance,0)-1)<1e-12);assert.equal(odds.filter(x=>x.exclusive).length,8);assert.equal(odds.find(x=>x.id==='gold').chance,.3);
});
