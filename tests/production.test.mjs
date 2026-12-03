import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,cpSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {SQLiteDatabase,migrate} from '../lib/production/sqlite.mjs';
import {sameOrigin} from '../lib/production/origin.mjs';
import {onlinePlayers,touchOnlineTab,closeOnlineTab} from '../lib/game/online-players.mjs';
import {randomUUID} from 'node:crypto';

test('online count tracks duplicate tabs independently and expiry without changing player saves',async()=>{
 const db=new SQLiteDatabase(':memory:');try{
  migrate(db);const now=100000;
  const add=(id,onlineUntil,realm='test',extra={})=>db.prepare('INSERT INTO players(id,realm,name,state,version) VALUES(?,?,?,?,0)').bind(id,realm,id,JSON.stringify({onlineUntil,...extra})).run();
  await add('active-a',now+60000);await add('active-b',now+60000);await add('test:merchant',now+60000);await add('suspended',now+60000,'test',{adminSuspended:true});await add('other-world',now+60000,'other');
  const before=(await db.prepare('SELECT id,state,version FROM players ORDER BY id').all()).results;
  const first=randomUUID(),second=randomUUID(),third=randomUUID();
  await touchOnlineTab(db,'active-a',first,now);await touchOnlineTab(db,'active-a',second,now);await touchOnlineTab(db,'active-b',third,now);
  await touchOnlineTab(db,'active-a',first,now); // Repeated heartbeat is not a new tab.
  for(const id of ['test:merchant','suspended','other-world','unknown'])await touchOnlineTab(db,id,randomUUID(),now);
  await touchOnlineTab(db,'active-a','invalid-id',now);
  assert.deepEqual(await onlinePlayers(db,now),{onlinePlayers:3,onlineUpdatedAt:now});
  assert.equal(await closeOnlineTab(db,'active-b',first,now),true); // Cannot remove another account's tab.
  assert.equal((await onlinePlayers(db,now)).onlinePlayers,3);
  assert.equal(await closeOnlineTab(db,'active-a',second,now),true);
  assert.equal((await onlinePlayers(db,now)).onlinePlayers,2);
  await touchOnlineTab(db,'active-a',first,now+20000);
  assert.equal((await onlinePlayers(db,now+60000)).onlinePlayers,1);
  assert.equal((await onlinePlayers(db,now+80000)).onlinePlayers,0);
  assert.equal(await closeOnlineTab(db,'active-a',first,now+80000),false);
  assert.deepEqual((await db.prepare('SELECT id,state,version FROM players ORDER BY id').all()).results,before);
 }finally{db.close();}
});

test('all migrations apply once and preserve existing saves and all economy tables',async()=>{
 const db=new SQLiteDatabase(':memory:');try{
  migrate(db);const names=(await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()).results.map(r=>r.name);
  for(const name of ['players','listings','ledger','payments','transaction_guards','admin_audit','shop_offers','shop_settings','shop_orders','shop_audit','battle_pass_players','battle_pass_seasons','battle_pass_audit','boost_audit','boost_definitions','server_boosts'])assert.ok(names.includes(name),name);
  await db.prepare("INSERT INTO players(id,realm,name,state,version) VALUES('test','test','Preserve','{}',7)").run();migrate(db);
  assert.equal((await db.prepare('SELECT version FROM players').first()).version,7);
  assert.equal((await db.prepare('SELECT count(*) n FROM production_migrations').first()).n,7);
 }finally{db.close();}
});
test('failed guard rolls back every statement and duplicate operations cannot credit twice',async()=>{
 const db=new SQLiteDatabase(':memory:');try{
  migrate(db);await db.prepare("INSERT INTO players VALUES('p','test','P','{}',0)").run();
  await assert.rejects(db.batch([db.prepare("UPDATE players SET version=99 WHERE id='p'"),db.prepare("INSERT INTO transaction_guards VALUES('bad',0)")]));
  assert.equal((await db.prepare('SELECT version FROM players').first()).version,0);
  await db.batch([db.prepare("INSERT INTO transaction_guards VALUES('once',1)"),db.prepare("UPDATE players SET version=version+1 WHERE id='p'")]);
  await assert.rejects(db.batch([db.prepare("UPDATE players SET version=version+1 WHERE id='p'"),db.prepare("INSERT INTO transaction_guards VALUES('once',1)")]));
  assert.equal((await db.prepare('SELECT version FROM players').first()).version,1);
 }finally{db.close();}
});
test('migration checksums reject edited history; SQLite backup preserves data',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'veio-sql-')),db=new SQLiteDatabase(join(dir,'source.sqlite'));
 try{cpSync('drizzle',join(dir,'migrations'),{recursive:true});migrate(db,join(dir,'migrations'));
  const file=join(dir,'migrations','0001_admin_audit.sql');writeFileSync(file,readFileSync(file,'utf8')+'\n-- modified');
  assert.throws(()=>migrate(db,join(dir,'migrations')),/changed after application/);
  await db.backup(join(dir,'backup.sqlite'));const backup=new SQLiteDatabase(join(dir,'backup.sqlite'));try{assert.equal((await backup.prepare('SELECT count(*) n FROM production_migrations').first()).n,7);}finally{backup.close();}
 }finally{db.close();rmSync(dir,{recursive:true,force:true});}
});
test('origin checks use frontend origin across proxies and reject missing or hostile origins',()=>{
 const prior=process.env.APP_ORIGIN;try{process.env.APP_ORIGIN='https://game.example';assert.ok(sameOrigin('https://game.example','https://backend.example/api/game'));for(const origin of [null,'null','https://other.example','https://game.example.evil'])assert.equal(sameOrigin(origin,'https://backend.example/api/game'),false);}finally{if(prior===undefined)delete process.env.APP_ORIGIN;else process.env.APP_ORIGIN=prior;}
});
