import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultBattlePass,validatePassConfig,passView,newPassProgress,applyPassOperation} from '../lib/game/battle-pass.mjs';
import {defaultPassMissions,expandPassMissions} from '../lib/game/pass-missions.mjs';
import {passMonth,passReset,recordPassActivity,setPassSeason,missionCount,missionClaimKey} from '../lib/game/pass-activity.mjs';
import {createState,settle} from '../lib/game/engine.mjs';
const at=Date.parse('2026-12-02T15:00:00Z');
const counts=missions=>['daily','weekly','monthly'].map(p=>missions.filter(m=>m.period===p).length);
test('forty varied missions have exactly ten daily, ten weekly and twenty monthly objectives',()=>{
 const c=defaultBattlePass(at);assert.deepEqual(counts(c.missions),[10,10,20]);assert.equal(new Set(c.missions.map(m=>m.id)).size,40);
 for(const period of ['daily','weekly','monthly'])assert.equal(new Set(c.missions.filter(m=>m.period===period).map(m=>m.metric)).size,10);
 assert.deepEqual(validatePassConfig(c),c);assert.equal(defaultPassMissions().length,40);
});
test('monthly resets use calendar months in Brasilia, including leap February and year changes',()=>{
 for(const [time,next] of [['2026-12-31T23:59:59-03:00','2027-01-01T00:00:00-03:00'],['2028-02-28T12:00:00-03:00','2028-03-01T00:00:00-03:00'],['2026-04-15T12:00:00-03:00','2026-05-01T00:00:00-03:00']])assert.equal(passReset('monthly',Date.parse(time)),Date.parse(next));
 assert.equal(passMonth(Date.parse('2027-01-01T02:59:59Z'))+1,passMonth(Date.parse('2027-01-01T03:00:00Z')));
});
test('online and offline settlements split monthly progress exactly at midnight',()=>{
 const start=Date.parse('2027-01-01T02:59:30Z'),c=defaultBattlePass(at);for(const offline of [false,true]){
  const s=createState(`monthly-${offline}`,'Teste',start);setPassSeason(s,c);s.onlineUntil=offline?start:start+120000;settle(s,start+120000,{rareDrops:false});
  assert.equal(s.passActivity.monthly[passMonth(start)].workSeconds,offline?7.5:30);assert.equal(s.passActivity.monthly[passMonth(start+120000)].workSeconds,offline?22.5:90);
 }
});
test('monthly claim is once per calendar month; old progress never carries into the next month',()=>{
 const c=defaultBattlePass(at),s=createState('monthly-claim','Teste',at),m=c.missions.find(m=>m.id==='monthly-materials');setPassSeason(s,c);
 recordPassActivity(s,{materials:m.target},at);const g=applyPassOperation(s,c,newPassProgress(),{type:'passMission',id:m.id},'first',at);assert.throws(()=>applyPassOperation(s,c,g.progress,{type:'passMission',id:m.id},'again',at));
 const next=Date.parse('2027-01-01T03:00:00Z');assert.equal(missionCount(s,c,m,next),0);assert.notEqual(missionClaimKey(m,at),missionClaimKey(m,next));
 recordPassActivity(s,{materials:m.target},next);const second=applyPassOperation(s,c,g.progress,{type:'passMission',id:m.id},'second-month',next);assert.equal(second.progress.xp,m.xp*2);
});
test('upgrading the active pass preserves IDs, existing goals, VIP, rewards and already claimed seasonal points',()=>{
 const c=defaultBattlePass(at),old={...c,missions:[...c.missions.filter(m=>m.period==='daily').slice(0,4),...c.missions.filter(m=>m.period==='weekly').slice(0,3),...c.missions.filter(m=>m.period==='monthly').slice(0,5).map(m=>({...m,id:m.id.replace('monthly-','season-'),period:'season'}))]};delete old.missionPackVersion;delete old.missionPackAt;
 const upgraded=validatePassConfig(expandPassMissions(old,at+1));assert.deepEqual(counts(upgraded.missions),[10,10,20]);assert.equal(upgraded.id,old.id);assert.deepEqual(upgraded.rewards,old.rewards);assert.equal(upgraded.vipPrice,old.vipPrice);assert.equal(upgraded.missions[0].id,old.missions[0].id);assert.deepEqual(expandPassMissions(upgraded,at+2),upgraded);
 const s=createState('old-pass','Teste',at);setPassSeason(s,old);recordPassActivity(s,{materials:50000},at);delete s.passActivity.monthly;setPassSeason(s,upgraded);assert.equal(s.passActivity.monthly[passMonth(at)].materials,50000);
 const p={xp:300,vip:true,missions:['season-materials:season'],rewards:['free:1','vip:1']},view=passView(s,upgraded,p,at+1);assert.equal(view.missions.find(m=>m.id==='season-materials').claimed,true);assert.equal(view.missions.find(m=>m.id==='season-materials').ready,false);assert.equal(view.progress.vip,true);assert.deepEqual(view.progress.rewards,p.rewards);
 setPassSeason(s,upgraded);assert.equal(s.passActivity.monthly[passMonth(at)].materials,50000);
});
