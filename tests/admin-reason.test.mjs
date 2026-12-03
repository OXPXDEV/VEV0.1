import test from 'node:test';
import assert from 'node:assert/strict';
import {adminReason} from '../lib/game/admin-reason.mjs';
test('catalog creation supplies useful audit text when the separate reason is empty or omitted',()=>{
 for(const reason of [undefined,'','  ']){
  assert.match(adminReason({type:'boostCreate',definition:{name:'XP iniciante'},reason}),/XP iniciante/);
  assert.match(adminReason({type:'shopOffer',offer:{mode:'bundle',title:'Bônus Iniciantes'},reason}),/pacote.*Bônus Iniciantes/);
 }
 assert.equal(adminReason({type:'boostCreate',definition:{name:'Carta'},reason:' Motivo informado '}),'Motivo informado');
});
test('editing an existing offer or player data still requires a valid explicit reason',()=>{
 for(const action of [{type:'shopOffer',id:'existing'},{type:'profile'},{type:'reset'},{type:'boostGrant'},{type:'boostServer'}])assert.throws(()=>adminReason({...action,reason:''}),/motivo/);
 for(const reason of ['x','x'.repeat(301)])assert.throws(()=>adminReason({type:'boostCreate',reason}),/motivo/);
});
