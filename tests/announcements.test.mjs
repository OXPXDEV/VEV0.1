import test from 'node:test';
import assert from 'node:assert/strict';
import {validateAnnouncement,announcementText,announcementStatus} from '../lib/game/announcements.mjs';
import {adminReason} from '../lib/game/admin-reason.mjs';
const input=()=>({kind:'update',priority:1,active:true,startsAt:1000,endsAt:5000,content:{'pt-BR':{title:'Novidades da mina',body:'Uma mensagem\ncom duas linhas.'},en:{title:'Mine news',body:'A message\nwith two lines.'}}});
test('announcements validate schedules and preserve authored text without interpreting markup',()=>{
 const value=input();value.content['pt-BR'].body='<script>não executar</script>\nTexto com <b>marcação literal</b>.';
 const result=validateAnnouncement(value);assert.equal(result.content['pt-BR'].body,value.content['pt-BR'].body);assert.equal(result.kind,'update');assert.equal(result.startsAt,1000);assert.equal(result.endsAt,5000);assert.equal(result.content.en.title,'Mine news');
 assert.notEqual(result,value);assert.notEqual(result.content,value.content);
});
test('invalid dates, fields and oversized messages cannot reach storage',()=>{
 for(const patch of [{kind:'reward'},{priority:-1},{priority:1.5},{active:1},{startsAt:NaN},{startsAt:-1},{startsAt:Infinity},{endsAt:1000},{endsAt:999},{content:{}},{content:{'pt-BR':{title:'Oi',body:'Teste'}}},{content:{'pt-BR':{title:'A'.repeat(101),body:'Teste'}}},{content:{'pt-BR':{title:'Teste',body:'A'.repeat(6001)}}}])assert.throws(()=>validateAnnouncement({...input(),...patch}),JSON.stringify(patch));
 assert.equal(validateAnnouncement({...input(),endsAt:null}).endsAt,null);
});
test('translated announcement content falls back per field to Portuguese and keeps the original intact',()=>{
 const value=validateAnnouncement(input()),before=JSON.stringify(value);value.content.es.title='Noticias';
 assert.deepEqual(announcementText(value,'en'),{title:'Mine news',body:'A message\nwith two lines.'});assert.deepEqual(announcementText(value,'es'),{title:'Noticias',body:'Uma mensagem\ncom duas linhas.'});assert.deepEqual(announcementText(value,'unknown'),announcementText(value,'pt-BR'));
 assert.equal(JSON.parse(before).content.es.title,'');
});
test('scheduled, inactive, visible and expired announcements have distinct boundaries',()=>{
 const value=validateAnnouncement(input());assert.equal(announcementStatus(value,999),'Agendado');assert.equal(announcementStatus(value,1000),'Em exibição');assert.equal(announcementStatus(value,4999),'Em exibição');assert.equal(announcementStatus(value,5000),'Encerrado');assert.equal(announcementStatus({...value,active:false},2000),'Inativo');
});
test('creating an announcement records its title automatically while editing requires an audit reason',()=>{
 const notice=validateAnnouncement(input());assert.match(adminReason({type:'announcementSave',notice}),/Novidades da mina/);assert.throws(()=>adminReason({type:'announcementSave',id:'existing',notice,reason:''}),/motivo/);assert.equal(adminReason({type:'announcementSave',id:'existing',notice,reason:'Corrigir o horário'}),'Corrigir o horário');
});
