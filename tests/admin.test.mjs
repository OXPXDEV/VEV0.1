import test from 'node:test';
import assert from 'node:assert/strict';
import {applyAdminChange as change,adminAllowed,adminSameOrigin} from '../lib/game/admin-actions.mjs';
import {createState,addXP,settle,workingMiners,ownedTools} from '../lib/game/engine.mjs';
import {CRYSTALS,ESSENCES,UNIQUE_PICKAXES} from '../lib/game/relics.mjs';
import {xpThreshold} from '../lib/game/catalog.mjs';
const fixture=()=>createState('target','Teste',1000),context={target:'target',actor:'owner',seed:'trusted',now:2000};
test('admin writes reject foreign and opaque origins before authorization or mutations',()=>{
 const url='https://game.example/api/admin';assert.equal(adminSameOrigin('https://game.example',url),true);assert.equal(adminSameOrigin(null,url),false);
 for(const origin of ['null','https://other.example','http://game.example','https://game.example.evil','https://game.example:8080'])assert.equal(adminSameOrigin(origin,url),false);
});
test('admin authorization is exact, explicit and disabled without configuration',()=>{
 for(const value of [undefined,'','other',' owner-other ','*'])assert.equal(adminAllowed('owner',value),false);
 assert.equal(adminAllowed('owner','first, owner ,last'),true);assert.equal(adminAllowed('Owner','owner'),false);assert.equal(adminAllowed('',','),false);
});
test('all fungible kinds adjust independently, discovering materials only when explicit',()=>{
 let s=fixture();for(const [kind,itemId,bag,key]of [['ore',101,'ores',101],['crystal',CRYSTALS[0].id,'crystals',CRYSTALS[0].id],['essence',ESSENCES[0].id,'essences',ESSENCES[0].id],['chest','expedition-chest','chestLoot','chests'],['chestKey','expedition-key','chestLoot','keys']]){
  s=change(s,{type:'stock',kind,itemId,mode:'add',quantity:10},context);assert.equal(s[bag][key],10);
  s=change(s,{type:'stock',kind,itemId,mode:'remove',quantity:4},context);assert.equal(s[bag][key],6);
  s=change(s,{type:'stock',kind,itemId,mode:'set',quantity:3},context);assert.equal(s[bag][key],3);
 }assert.equal(s.minedOres[101],undefined);assert.equal(s.foundCrystals.brasa,undefined);
 s=change(s,{type:'stock',kind:'ore',itemId:101,mode:'set',quantity:3,discover:true},context);assert.equal(s.minedOres[101],true);
 s=change(s,{type:'stock',kind:'crystal',itemId:'brasa',mode:'add',quantity:1,discover:true},context);assert.equal(s.foundCrystals.brasa,true);
});
test('malformed and overflowing admin grants fail without touching the save',()=>{
 const s=fixture(),before=structuredClone(s);for(const quantity of [-1,'1',true,null,.5,1e13,NaN])assert.throws(()=>change(s,{type:'stock',kind:'ore',itemId:1,mode:'add',quantity},context));
 assert.throws(()=>change(s,{type:'stock',kind:'ore',itemId:1,mode:'remove',quantity:1},context));
 assert.throws(()=>change(s,{type:'stock',kind:'essence',itemId:'fake',mode:'add',quantity:1},context));
 assert.throws(()=>change(s,{type:'profile',name:'Valid',gold:-1},context));assert.deepEqual(s,before);
});
test('all 90 appearances can be granted with capped XP and canonical level growth',()=>{
 for(let skin=0;skin<90;skin++){const s=change(fixture(),{type:'grantMiner',skin,rarity:5,passive:2,level:20,quantity:1},context),m=s.miners.at(-1);assert.equal(m.skin,skin);assert.equal(m.level,20);assert.equal(m.xp,xpThreshold(20));assert.equal(m.history.length,19);assert.equal(m.active,false);assert.equal(m.tool,null);assert.equal(m.passive,2);assert.equal(m.rarity,5);}
 assert.throws(()=>change(fixture(),{type:'grantMiner',skin:94,rarity:0,passive:-1,level:1,quantity:1},context));
});
test('editing level recalculates growth deterministically instead of adding it twice',()=>{
 let s=change(fixture(),{type:'grantMiner',skin:78,rarity:3,passive:-1,level:20,quantity:1},context);const m=s.miners.at(-1);
 const edit={type:'editMiner',...m,level:7};s=change(s,edit,context);const expected=structuredClone(m);expected.level=1;expected.xp=0;expected.history=[];expected.growth={strength:0,speed:0,luck:0,efficiency:0};addXP(expected,xpThreshold(7));assert.deepEqual(s.miners.at(-1).growth,expected.growth);
 s=change(s,{...edit,level:20},context);assert.deepEqual(s.miners.at(-1).growth,m.growth);assert.equal(s.miners.at(-1).history.length,19);
});
test('miner removal returns equipment, clears team slot and protects last/escrow miners',()=>{
 let s=fixture();assert.throws(()=>change(s,{type:'removeMiner',id:s.miners[0].id},context));
 s=change(s,{type:'grantMiner',skin:89,rarity:0,passive:0,level:1,quantity:1},context);const id=s.miners[0].id,tool=s.miners[0].toolId;s=change(s,{type:'removeMiner',id},context);assert.equal(s.teamSlots[0],null);assert.ok(s.tools.some(t=>t.id===tool));assert.equal(s.miners.length,1);
 s.miners[0].listed=true;assert.throws(()=>change(s,{type:'editMiner',...s.miners[0]},context),/anúncio/);
});
test('all unique recipes preserve tier; enchantments work on equipped and free items',()=>{
 for(const unique of UNIQUE_PICKAXES){const s=change(fixture(),{type:'grantTool',uniqueId:unique.id,tier:19,quantity:1,slots:3},context);assert.equal(s.tools[0].tier,unique.tier);assert.equal(s.tools[0].uniqueId,unique.id);}
 let s=fixture(),id=s.miners[0].toolId;s=change(s,{type:'editTool',id,slots:3,enchantments:[{slot:2,essence:ESSENCES[0].id}]},context);assert.equal(ownedTools(s)[0].enchantments[0].slot,2);
 assert.throws(()=>change(s,{type:'editTool',id,slots:3,enchantments:[{slot:0,essence:'firmeza'},{slot:1,essence:'firmeza'}]},context));
 s=change(s,{type:'removeTool',id},context);assert.equal(s.miners[0].tool,null);assert.equal(ownedTools(s).length,0);
});
test('depth and team edits respect 1000 depths and 20 slots, moving excess to reserve',()=>{
 let s=change(fixture(),{type:'progression',depth:1000,currentDepth:998,slots:20,completed:true},context);assert.equal(s.rank,100);assert.equal(s.mine,100);assert.equal(s.mineLevel,8);assert.equal(s.goldSlots,8);assert.equal(s.lumitaSlots,10);assert.equal(s.expeditionComplete,true);
 s=change(s,{type:'team',action:{type:'assign',id:s.miners[0].id,slot:19}},context);assert.ok(s.teamSlots[19]);
 s=change(s,{type:'progression',depth:12,currentDepth:3,slots:3},context);assert.equal(s.rank,2);assert.equal(s.mineLevel,3);assert.equal(s.teamSlots[19],null);assert.equal(s.miners[0].active,false);assert.equal(s.expeditionComplete,false);
 for(const [depth,slots]of [[1001,20],[1,21],[0,3]])assert.throws(()=>change(s,{type:'progression',depth,currentDepth:1,slots},context));
});
test('suspension freezes loot and XP and cannot bank offline production or suspend self',()=>{
 let s=change(fixture(),{type:'suspend',suspended:true},context);const xp=s.miners[0].xp;assert.equal(workingMiners(s).length,0);assert.equal(settle(s,864002000).ores,0);assert.equal(s.miners[0].xp,xp);
 s=change(s,{type:'suspend',suspended:false},{...context,now:864002000});assert.equal(settle(s,864002000).ores,0);assert.equal(s.miners[0].xp,xp);
 assert.throws(()=>change(s,{type:'suspend',suspended:true},{...context,actor:'target'}),/própria/);
});
test('reset requires typed confirmation and restarts tutorial without changing identity',()=>{
 const s=fixture();s.gold=9000;assert.throws(()=>change(s,{type:'reset'},context));const reset=change(s,{type:'reset',confirmation:'RESETAR'},context);assert.equal(reset.name,s.name);assert.equal(reset.gold,120);assert.equal(reset.unlockedDepth,1);assert.equal(reset.miners.length,0);assert.equal(reset.chestLoot.chests,0);
});
