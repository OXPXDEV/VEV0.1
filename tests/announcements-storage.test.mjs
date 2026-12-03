import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {SQLiteDatabase,migrate} from '../lib/production/sqlite.mjs';
import {publicAnnouncements,acknowledgeAnnouncement,saveAnnouncement,adminAnnouncementData} from '../lib/game/announcements.mjs';
const now=10000;
const value=(title='Aviso de teste',extra={})=>({kind:'news',priority:0,active:true,startsAt:1000,endsAt:null,content:{'pt-BR':{title,body:'Mensagem para todos os jogadores.'}},...extra});
const action=notice=>({key:randomUUID(),reason:'Validar o aviso',notice});
async function fixture(fn){const db=new SQLiteDatabase(':memory:');try{migrate(db);await fn(db);}finally{db.close();}}

test('notice delivery honors priority, schedule, inactive status and independent read receipts',()=>fixture(async db=>{
 const normal=await saveAnnouncement(db,'admin',action(value()),now);
 const urgent=await saveAnnouncement(db,'admin',action(value('Manutenção importante',{priority:2})),now);
 await saveAnnouncement(db,'admin',action(value('Aviso futuro',{startsAt:now+1})),now);
 await saveAnnouncement(db,'admin',action(value('Aviso expirado',{endsAt:now})),now);
 await saveAnnouncement(db,'admin',action(value('Rascunho inativo',{active:false})),now);
 const list=await publicAnnouncements(db,'player-a',now);assert.deepEqual(list.items.map(x=>x.id),[urgent.savedId,normal.savedId]);assert.ok(list.items.every(x=>x.readAt===null));
 const receipt=await acknowledgeAnnouncement(db,'player-a',{id:urgent.savedId,version:1},now);
 assert.equal(receipt.readAt,now);assert.equal((await acknowledgeAnnouncement(db,'player-a',{id:urgent.savedId,version:1},now+1)).readAt,now);
 assert.equal((await publicAnnouncements(db,'player-a',now)).items[0].readAt,now);assert.equal((await publicAnnouncements(db,'player-b',now)).items[0].readAt,null);
 await assert.rejects(acknowledgeAnnouncement(db,'player-a',{id:urgent.savedId,version:99},now),e=>e.status===409);
 await assert.rejects(acknowledgeAnnouncement(db,'player-a',{id:'unknown',version:1},now),e=>e.status===404);
}));
test('duplicate concurrent notice creation produces one item, one audit and the same saved ID',()=>fixture(async db=>{
 const request=action(value()),results=await Promise.all([saveAnnouncement(db,'admin',request,now),saveAnnouncement(db,'admin',request,now)]);
 assert.equal(results[0].savedId,results[1].savedId);assert.equal((await adminAnnouncementData(db)).items.length,1);assert.equal((await db.prepare('SELECT count(*) n FROM announcement_audit').first()).n,1);
}));
test('editing a notice invalidates only its old revision and archiving preserves history and reads',()=>fixture(async db=>{
 const created=await saveAnnouncement(db,'admin',action(value()),now),id=created.savedId;await acknowledgeAnnouncement(db,'reader',{id,version:1},now);
 const edited=await saveAnnouncement(db,'admin',{...action(value('Mensagem atualizada')),id,version:1},now+1);
 assert.equal(edited.items[0].version,2);assert.equal((await publicAnnouncements(db,'reader',now+1)).items[0].readAt,null);
 await assert.rejects(acknowledgeAnnouncement(db,'reader',{id,version:1},now+1),e=>e.status===409);
 await assert.rejects(saveAnnouncement(db,'admin',{...action(value('Sobrescrita antiga')),id,version:1},now+2),e=>e.status===409);
 await saveAnnouncement(db,'admin',{...action(value('Mensagem atualizada',{active:false})),id,version:2},now+2);
 assert.equal((await publicAnnouncements(db,'reader',now+3)).items.length,0);assert.equal((await adminAnnouncementData(db)).items[0].version,3);assert.equal((await db.prepare('SELECT count(*) n FROM announcement_reads').first()).n,1);assert.equal((await db.prepare('SELECT count(*) n FROM announcement_audit').first()).n,3);
}));
test('saving, acknowledging and retrying notices never changes player economy or inventory',()=>fixture(async db=>{
 const saved={name:'Player',gold:12345,lumita:456,miners:[{id:'keep-me'}],teamSlots:['keep-me'],tutorial:{step:'mine'}};
 await db.prepare('INSERT INTO players(id,realm,name,state,version) VALUES(?,?,?,?,?)').bind('player','test','Player',JSON.stringify(saved),7).run();
 const request=action(value()),created=await saveAnnouncement(db,'admin',request,now);await acknowledgeAnnouncement(db,'player',{id:created.savedId,version:1},now);await saveAnnouncement(db,'admin',request,now+2);await publicAnnouncements(db,'player',now+3);
 const row=await db.prepare('SELECT * FROM players WHERE id=?').bind('player').first();assert.equal(row.version,7);assert.deepEqual(JSON.parse(row.state),saved);
 const count=(await adminAnnouncementData(db)).items.length;
 await assert.rejects(saveAnnouncement(db,'admin',action(value('Invalido',{endsAt:500})),now));assert.equal((await adminAnnouncementData(db)).items.length,count);
}));
