import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync,cpSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {SQLiteDatabase,migrate} from '../lib/production/sqlite.mjs';
const listen=server=>new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server.address().port)));
const freePort=async()=>{const s=createServer();const p=await listen(s);await new Promise(r=>s.close(r));return p;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const users=new Map();
const token=id=>`${Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')}.${Buffer.from(JSON.stringify({sub:id,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated'})).toString('base64url')}.local-test-signature`;
// An isolated fake provider exercises the real SDK and cookie flow; production
// has no test user headers, auth bypass, or alternate authentication branch.
const auth=createServer(async(req,res)=>{
 let body='';for await(const chunk of req)body+=chunk;
 res.setHeader('Content-Type','application/json');
 if(req.url.startsWith('/auth/v1/token')){
  const {email,password}=JSON.parse(body),id=email==='admin@example.test'?'test-admin':'test-player';
  if(password!=='test-password-123'){res.statusCode=400;res.end(JSON.stringify({error:'invalid_grant'}));return;}
  const user={id,email,aud:'authenticated',role:'authenticated',created_at:new Date().toISOString(),app_metadata:{provider:'email'},user_metadata:{full_name:id}};
  const access_token=token(id);users.set(access_token,user);res.end(JSON.stringify({access_token,refresh_token:'test-refresh-'+id,token_type:'bearer',expires_in:3600,user}));return;
 }
 if(req.url==='/auth/v1/user'){
  const user=users.get((req.headers.authorization||'').replace('Bearer ',''));res.statusCode=user?200:401;res.end(JSON.stringify(user||{msg:'invalid token'}));return;
 }
 if(req.url.startsWith('/auth/v1/logout')){res.end('{}');return;}
 res.statusCode=404;res.end('{}');
});

test('production auth, persisted economy, admin covers and Vercel-style proxy',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'veio-production-')),processes=[];let log='';
 const runtime=resolve('.next/standalone');cpSync('public',join(runtime,'public'),{recursive:true});mkdirSync(join(runtime,'.next'),{recursive:true});cpSync('.next/static',join(runtime,'.next/static'),{recursive:true});cpSync('drizzle',join(runtime,'drizzle'),{recursive:true});
 try{
  const authPort=await listen(auth),port=await freePort(),base=`http://127.0.0.1:${port}`;
  const env={...process.env,NODE_ENV:'production',HOSTNAME:'127.0.0.1',APP_ORIGIN:base,NEXT_PUBLIC_SUPABASE_URL:`http://127.0.0.1:${authPort}`,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'test-public-key',ADMIN_USER_IDS:'test-admin',DATABASE_PATH:join(dir,'game.sqlite'),UPLOAD_DIR:join(dir,'uploads'),STORAGE_DRIVER:'local',BACKEND_URL:'',BACKEND_PROXY_SECRET:'',PORT:String(port),NEXT_TELEMETRY_DISABLED:'1'};
  async function boot(config){if(!config.BACKEND_URL){const db=new SQLiteDatabase(config.DATABASE_PATH);try{migrate(db);}finally{db.close();}}const child=spawn(process.execPath,['server.js'],{cwd:runtime,env:config,stdio:['ignore','pipe','pipe']});processes.push(child);child.stdout.on('data',x=>log+=x);child.stderr.on('data',x=>log+=x);for(let i=0;i<180;i++){if(child.exitCode!==null)throw Error(log);try{const r=await fetch(`http://127.0.0.1:${config.PORT}/api/health`,{signal:AbortSignal.timeout(1000)});if(r.ok)return child;}catch{}await wait(500);}throw Error('Server timeout: '+log);}
  const backend=await boot(env);
  const home=await fetch(base);assert.equal(home.status,200);assert.match(await home.text(),/Veio Eterno/);
  const assets=JSON.parse((await import('node:fs')).readFileSync('ASSET_MANIFEST.json','utf8'));const visual=assets.assets.find(x=>x.path.endsWith('.png'));assert.equal((await fetch(base+'/'+visual.path.replace(/^public\//,''))).status,200);
  const tabs=new Map();
  async function call(path='/api/game',body,cookie='',origin=base,url=base,tab){if(!tabs.has(cookie))tabs.set(cookie,randomUUID());tab??=tabs.get(cookie);const r=await fetch(url+path,{method:body?'POST':'GET',headers:{Origin:origin,Cookie:cookie,'X-Veio-Tab':tab,'Content-Type':'application/json'},body:body?JSON.stringify(body.type==='close'?{tab,...body}:body):undefined});const value=await r.json();return {status:r.status,...value};}
  assert.equal((await call()).status,401);
  const forged=await fetch(base+'/api/admin',{headers:{'oai-authenticated-user-id':'test-admin','oai-authenticated-user-email':'admin@example.test'}});assert.equal(forged.status,401);await forged.arrayBuffer();
  async function login(email,url=base){const r=await fetch(url+'/auth/login',{method:'POST',redirect:'manual',headers:{Origin:url,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({email,password:'test-password-123',mode:'login',return_to:'/'})});assert.equal(r.status,303);assert.equal(r.headers.get('location'),url+'/');return r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');}
  const player=await login('player@example.test'),admin=await login('admin@example.test');assert.ok(player);
  assert.equal((await call('/api/admin',undefined,player)).status,403);
  assert.equal((await call('/api/admin?view=access',undefined,admin)).allowed,true);
  const before=await call('/api/game',undefined,player);assert.equal(before.state.miners.length,0);assert.equal(before.onlinePlayers,1);assert.equal(before.state.tutorial.step,'welcome');assert.deepEqual(before.candidates,[]);
  const kits=await Promise.all([call('/api/game',{type:'tutorialStart',key:randomUUID()},player),call('/api/game',{type:'tutorialStart',key:randomUUID()},player)]);assert.ok(kits.every(x=>x.status===200));
  const kit=await call('/api/game',undefined,player);assert.equal(kit.state.chestLoot.chests,1);assert.equal(kit.state.chestLoot.keys,1);
  assert.equal((await call('/api/game',{type:'hire',id:'old-contract',key:randomUUID()},player)).status,400);
  assert.equal((await call('/api/game',{type:'list',kind:'chest',quantity:1,price:1,currency:'gold',key:randomUUID()},player)).status,400);
  const opening={type:'openChest',family:'mining',quantity:1,key:randomUUID()},first=await Promise.all([call('/api/game',opening,player),call('/api/game',opening,player)]);assert.ok(first.every(x=>x.status===200));
  const won=await call('/api/game',undefined,player);assert.equal(won.state.miners.length,1);assert.equal(won.state.chestLoot.chests,0);assert.equal(won.state.chestLoot.keys,0);assert.equal(won.state.tutorial.step,'equip');
  await call('/api/game',{type:'acknowledgeChest',id:opening.key,key:randomUUID()},player);
  const equipped=await call('/api/game',{type:'assign',slot:0,id:won.state.miners[0].id,key:randomUUID()},player);assert.equal(equipped.status,200);assert.equal(equipped.state.tutorial.step,'mine');assert.equal(equipped.state.miners[0].tool,0);
  const again=await call('/api/game',{type:'tutorialStart',key:randomUUID()},player);assert.equal(again.state.chestLoot.chests,0);assert.equal(again.state.miners.length,1);
  await call('/api/game',undefined,admin);
  assert.equal((await call('/api/game?section=online',undefined,player)).onlinePlayers,2);
  const duplicateTab=randomUUID();
  assert.equal((await call('/api/game',undefined,player,base,base,duplicateTab)).onlinePlayers,3);
  assert.equal((await call('/api/game?section=online',undefined,player)).onlinePlayers,3);
  await call('/api/game',{type:'close',tab:duplicateTab},player);
  assert.equal((await call('/api/game?section=online',undefined,player)).onlinePlayers,2);
  const stillActive=await call('/api/game',undefined,player);assert.ok(stillActive.state.onlineUntil>stillActive.now);
  await call('/api/game',{type:'close'},admin);
  assert.equal((await call('/api/game?section=online',undefined,player)).onlinePlayers,1);
  assert.equal((await call('/api/announcements',undefined,'')).status,401);
  assert.equal((await call('/api/admin?view=announcements',undefined,player)).status,403);
  const notice={kind:'update',priority:1,active:true,startsAt:Date.now()-1000,endsAt:null,content:{'pt-BR':{title:'Novidade da expedição',body:'Mensagem de atualização para os jogadores.'},en:{title:'Expedition update',body:'An update for players.'}}};
  const creation={type:'announcementSave',notice,key:randomUUID()};
  assert.equal((await call('/api/admin',creation,player)).status,403);
  const notices=await Promise.all([call('/api/admin',creation,admin),call('/api/admin',creation,admin)]);assert.ok(notices.every(x=>x.status===200),JSON.stringify(notices));
  const noticeId=notices[0].announcements.savedId;assert.ok(noticeId);assert.equal(notices[0].announcements.items.length,1);
  assert.equal((await call('/api/announcements',undefined,player)).items[0].readAt,null);
  const read={type:'read',id:noticeId,version:1,player:'test-admin'};
  assert.equal((await call('/api/announcements',read,player,'https://evil.example')).status,403);
  assert.equal((await call('/api/announcements',{...read,version:99},player)).status,409);
  assert.equal((await call('/api/announcements',read,player)).status,200);
  assert.ok((await call('/api/announcements',undefined,player)).items[0].readAt);
  assert.equal((await call('/api/announcements',undefined,admin)).items[0].readAt,null);
  const updatedNotice={...notice,content:{...notice.content,'pt-BR':{title:'Novidade revisada',body:'Segunda versão da mensagem.'}}};
  const updated=await call('/api/admin',{type:'announcementSave',id:noticeId,version:1,notice:updatedNotice,key:randomUUID(),reason:'Atualizar a informação'},admin);assert.equal(updated.status,200);assert.equal(updated.announcements.items[0].version,2);
  assert.equal((await call('/api/announcements',undefined,player)).items[0].readAt,null);
  assert.equal((await call('/api/admin',{type:'announcementSave',id:noticeId,version:1,notice,key:randomUUID(),reason:'Edição antiga'},admin)).status,409);
  assert.equal((await call('/api/announcements',{...read,version:2},player)).status,200);
  const future=await call('/api/admin',{type:'announcementSave',notice:{...notice,startsAt:Date.now()+3600000},key:randomUUID()},admin);assert.equal(future.status,200);assert.equal((await call('/api/announcements',undefined,player)).items.length,1);
  const operation={type:'deposit',amount:1000,key:randomUUID()};const result=await Promise.all([call('/api/game',operation,player),call('/api/game',operation,player)]);assert.ok(result.every(x=>x.status===200),JSON.stringify(result));
  const after=await call('/api/game',undefined,player);assert.equal(after.state.lumita,before.state.lumita+1000);
  assert.equal((await call('/api/game',{type:'deposit',amount:1,key:randomUUID()},player,'https://evil.example')).status,403);
  assert.equal((await call('/api/payments',{type:'deposit'},player)).status,403);
  const pass=await call('/api/game?section=pass',undefined,player);assert.equal(pass.status,200);for(const [period,count] of [['daily',10],['weekly',10],['monthly',20]])assert.equal(pass.battlePass.missions.filter(m=>m.period===period).length,count);
  assert.equal((await call('/api/game?section=shop',undefined,player)).status,200);
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64');
  const form=new FormData();form.set('cover',new Blob([png],{type:'image/png'}),'cover.png');
  const upload=await fetch(base+'/api/admin/shop-cover',{method:'POST',headers:{Origin:base,Cookie:admin},body:form});const cover=await upload.json();assert.equal(upload.status,200,JSON.stringify(cover));
  const image=await fetch(base+cover.cover,{headers:{Cookie:player}});assert.equal(image.status,200);assert.deepEqual(Buffer.from(await image.arrayBuffer()),png);

  // Fishing uses the same authenticated API, save versions, idempotency and escrow.
  assert.equal((await call('/api/admin?view=fishing',undefined,player)).status,403);
  let fishingAdmin=await call('/api/admin?view=fishing',undefined,admin);assert.equal(fishingAdmin.status,200);
  const fishingConfig={type:'fishingConfig',expectedVersion:fishingAdmin.fishing.settings.version,config:{...fishingAdmin.fishing.settings,depositSeconds:2.5},key:randomUUID(),reason:'Validar configuração da pesca'};
  assert.equal((await call('/api/admin',fishingConfig,player)).status,403);
  const savedFishing=await call('/api/admin',fishingConfig,admin);assert.equal(savedFishing.status,200,JSON.stringify(savedFishing));assert.equal(savedFishing.fishing.settings.version,1);
  assert.equal((await call('/api/admin',fishingConfig,admin)).replayed,true);
  async function playerAdjust(target,action){const detail=await call('/api/admin?view=player&id='+target,undefined,admin);return call('/api/admin',{...action,target,expectedVersion:detail.detail.version,reason:'Teste integrado da pesca',key:randomUUID()},admin);}
  assert.equal((await playerAdjust('test-player',{type:'progression',depth:41,currentDepth:41,slots:2})).status,200);
  const fishingStarter={type:'fishing.starter',key:randomUUID()},starterResults=await Promise.all([call('/api/game',fishingStarter,player),call('/api/game',fishingStarter,player)]);assert.ok(starterResults.every(x=>x.status===200));
  const fishingKit=await call('/api/game',undefined,player);assert.equal(fishingKit.state.fishing.chests,1);assert.equal(fishingKit.state.fishing.keys,1);assert.equal(fishingKit.state.fishing.rods.length,1);
  const fishOpen={type:'fishing.openChest',quantity:1,key:randomUUID()},fishRolls=await Promise.all([call('/api/game',fishOpen,player),call('/api/game',fishOpen,player)]);assert.ok(fishRolls.every(x=>x.status===200));
  const fishWon=await call('/api/game',undefined,player);assert.equal(fishWon.state.fishing.fishers.length,1);assert.equal(fishWon.state.fishing.fishers[0].rarity,0);assert.equal(fishWon.state.fishing.chests,0);assert.equal(fishWon.state.fishing.keys,0);
  const fishEquipped=await call('/api/game',{type:'fishing.assign',slot:0,id:fishWon.state.fishing.fishers[0].id,key:randomUUID()},player);assert.equal(fishEquipped.status,200);assert.equal(fishEquipped.state.fishing.fishers[0].rod.tier,0);
  assert.equal((await playerAdjust('test-player',{type:'grantFishing',kind:'fish',itemId:'fish-5',quantity:10})).status,200);
  const grantRod=await playerAdjust('test-player',{type:'grantFishing',kind:'rod',itemId:'rod-2',quantity:2});assert.equal(grantRod.status,200);assert.equal(grantRod.detail.state.fishing.rods.length,2);
  assert.equal((await playerAdjust('test-player',{type:'grantFishing',kind:'fisher',itemId:8,quantity:1,rarity:3,level:7,passive:2})).status,200);
  assert.equal((await call('/api/game',{type:'fishing.lock',fishId:'fish-5',locked:true,key:randomUUID()},player)).status,200);
  assert.equal((await call('/api/game',{type:'list',kind:'fish',itemId:'fish-5',quantity:2,price:7,currency:'gold',key:randomUUID()},player)).status,400);
  await call('/api/game',{type:'fishing.lock',fishId:'fish-5',locked:false,key:randomUUID()},player);
  const fishList={type:'list',kind:'fish',itemId:'fish-5',quantity:2,price:7,currency:'gold',key:randomUUID()};assert.equal((await call('/api/game',fishList,player)).status,200);
  let fishMarket=await call('/api/game?section=market',undefined,admin),fishListing=fishMarket.listings.find(l=>l.kind==='fish'&&l.seller==='test-player');assert.ok(fishListing);
  const fishBuy={type:'buy',id:fishListing.id,key:randomUUID()},fishBuys=await Promise.all([call('/api/game',fishBuy,admin),call('/api/game',fishBuy,admin)]);assert.ok(fishBuys.every(x=>x.status===200));
  assert.equal((await call('/api/game',undefined,admin)).state.fishing.fish['fish-5'],2);
  const fishBalance=await call('/api/game',undefined,player);assert.equal(fishBalance.state.fishing.fish['fish-5'],8);
  assert.equal((await call('/api/game',{type:'list',kind:'fish',itemId:'fish-5',quantity:2,price:7,currency:'lumita',key:randomUUID()},player)).status,200);
  const fishLock=await call('/api/game',{type:'fishing.lock',fishId:'fish-5',locked:true,key:randomUUID()},player);assert.equal(fishLock.status,200);assert.equal(fishLock.state.fishing.fish['fish-5'],8);
  assert.equal((await call('/api/game?section=market',undefined,player)).listings.filter(l=>l.kind==='fish'&&l.seller==='test-player').length,0);
  const persistedFisherId=fishWon.state.fishing.fishers[0].id;
  // Forest transactions share authenticated persistence and exact escrow delivery.
  assert.equal((await call('/api/admin?view=forest',undefined,player)).status,403);
  const forestAdmin=await call('/api/admin?view=forest',undefined,admin);assert.equal(forestAdmin.status,200);
  const forestConfig={type:'forestConfig',expectedVersion:forestAdmin.forest.settings.version,config:{...forestAdmin.forest.settings,depositSeconds:2.5},reason:'Validar floresta',key:randomUUID()};
  const configuredForest=await call('/api/admin',forestConfig,admin);assert.equal(configuredForest.status,200,JSON.stringify(configuredForest));assert.equal((await call('/api/admin',forestConfig,admin)).replayed,true);
  const forestStarter={type:'forest.starter',key:randomUUID()},forestKits=await Promise.all([call('/api/game',forestStarter,player),call('/api/game',forestStarter,player)]);assert.ok(forestKits.every(x=>x.status===200));
  const forestKit=await call('/api/game',undefined,player);assert.equal(forestKit.state.forest.chests,1);assert.equal(forestKit.state.forest.keys,1);assert.equal(forestKit.state.forest.axes.length,1);assert.equal(forestKit.state.forest.maps[1].nodes.length,96);
  const forestOpen={type:'forest.openChest',quantity:1,key:randomUUID()},forestRolls=await Promise.all([call('/api/game',forestOpen,player),call('/api/game',forestOpen,player)]);assert.ok(forestRolls.every(x=>x.status===200));
  const forestWon=await call('/api/game',undefined,player);assert.equal(forestWon.state.forest.workers.length,1);assert.equal(forestWon.state.forest.workers[0].rarity,0);assert.equal(forestWon.state.forest.chests,0);assert.equal(forestWon.state.forest.keys,0);
  const forestEquipped=await call('/api/game',{type:'forest.assign',slot:0,id:forestWon.state.forest.workers[0].id,key:randomUUID()},player);assert.equal(forestEquipped.status,200);assert.equal(forestEquipped.state.forest.workers[0].axe.tier,0);
  assert.equal((await call('/api/game',{type:'forest.unlock',depth:1,configVersion:1,key:randomUUID()},player)).status,400);
  assert.equal((await call('/api/game',{type:'forest.visit',forest:100,level:1,key:randomUUID()},player)).status,400);
  assert.equal((await playerAdjust('test-player',{type:'grantForest',kind:'wood',itemId:'wood-595',quantity:40})).status,200);
  assert.equal((await playerAdjust('test-player',{type:'grantForest',kind:'lumberjack',itemId:8,quantity:1,rarity:3,level:7,passive:2})).status,200);
  assert.equal((await playerAdjust('test-player',{type:'grantForest',kind:'axe',itemId:'axe-2',quantity:2})).status,200);
  await call('/api/game',{type:'forest.lock',woodId:'wood-595',locked:true,key:randomUUID()},player);
  assert.equal((await call('/api/game',{type:'list',kind:'wood',itemId:'wood-595',quantity:2,price:7,currency:'gold',key:randomUUID()},player)).status,400);
  await call('/api/game',{type:'forest.lock',woodId:'wood-595',locked:false,key:randomUUID()},player);
  assert.equal((await call('/api/game',{type:'list',kind:'wood',itemId:'wood-595',quantity:2,price:7,currency:'gold',key:randomUUID()},player)).status,200);
  const forestMarket=await call('/api/game?section=market',undefined,admin),woodListing=forestMarket.listings.find(l=>l.kind==='wood'&&l.seller==='test-player');assert.ok(woodListing);
  const forestBuy={type:'buy',id:woodListing.id,key:randomUUID()},forestBuys=await Promise.all([call('/api/game',forestBuy,admin),call('/api/game',forestBuy,admin)]);assert.ok(forestBuys.every(x=>x.status===200));
  assert.equal((await call('/api/game',undefined,admin)).state.forest.wood['wood-595'],2);
  assert.equal((await call('/api/game',{type:'list',kind:'wood',itemId:'wood-595',quantity:2,price:7,currency:'lumita',key:randomUUID()},player)).status,200);
  const woodLock=await call('/api/game',{type:'forest.lock',woodId:'wood-595',locked:true,key:randomUUID()},player);assert.equal(woodLock.status,200);assert.equal(woodLock.state.forest.wood['wood-595'],38);
  assert.equal((await call('/api/game?section=market',undefined,player)).listings.filter(l=>l.kind==='wood'&&l.seller==='test-player').length,0);
  const persistedLumberjackId=forestWon.state.forest.workers[0].id;

  // Restart the actual process against the same SQLite file.
  backend.kill('SIGTERM');await new Promise(r=>backend.once('exit',r));
  const proxyPort=await freePort(),frontend=`http://127.0.0.1:${proxyPort}`,secret='isolated-test-proxy-secret-32-characters';
  await boot({...env,APP_ORIGIN:frontend,BACKEND_PROXY_SECRET:secret});
  await boot({...env,PORT:String(proxyPort),APP_ORIGIN:frontend,BACKEND_URL:base,BACKEND_PROXY_SECRET:secret});
  assert.equal((await call('/api/game',undefined,player)).status,403);
  const proxyCookie=await login('player@example.test',frontend),persisted=await call('/api/game',undefined,proxyCookie,frontend,frontend);
  assert.equal(persisted.status,200);assert.equal(persisted.state.lumita,after.state.lumita);assert.equal(persisted.state.fishing.fishers[0].id,persistedFisherId);assert.equal(persisted.state.fishing.settings.depositSeconds,2.5);assert.equal(persisted.state.fishing.fish['fish-5'],8);assert.equal(persisted.state.forest.workers[0].id,persistedLumberjackId);assert.equal(persisted.state.forest.settings.depositSeconds,2.5);assert.equal(persisted.state.forest.wood['wood-595'],38);
  const persistedNotices=await call('/api/announcements',undefined,proxyCookie,frontend,frontend);assert.equal(persistedNotices.status,200);assert.equal(persistedNotices.items.length,1);assert.equal(persistedNotices.items[0].id,noticeId);assert.equal(persistedNotices.items[0].version,2);assert.ok(persistedNotices.items[0].readAt);
  assert.equal((await call('/api/game',{type:'deposit',amount:1000,key:randomUUID()},proxyCookie,frontend,frontend)).status,200);
  const shop=await call('/api/game?section=shop',undefined,proxyCookie,frontend,frontend),offer=shop.offers.find(o=>o.id==='official-unique-chest');
  const purchase={type:'shopBuy',id:offer.id,version:offer.version,packs:1,rewardVersion:shop.uniqueSettings.version,key:randomUUID()};
  const buys=await Promise.all([call('/api/game',purchase,proxyCookie,frontend,frontend),call('/api/game',purchase,proxyCookie,frontend,frontend)]);assert.ok(buys.every(x=>x.status===200));
  const bought=await call('/api/game',undefined,proxyCookie,frontend,frontend);assert.equal(bought.state.chestLoot.uniqueChests,1);
  const opened=await call('/api/game',{type:'openChest',family:'unique',rewardVersion:shop.uniqueSettings.version,key:randomUUID()},proxyCookie,frontend,frontend);assert.equal(opened.status,200);assert.equal(opened.state.chestLoot.uniqueChests,0);assert.ok(opened.state.chestLoot.pending.prize);
  const logout=await fetch(frontend+'/auth/logout',{method:'POST',redirect:'manual',headers:{Origin:frontend,Cookie:proxyCookie}});assert.equal(logout.status,303);
  const db=new SQLiteDatabase(env.DATABASE_PATH);try{assert.equal((await db.prepare('SELECT count(*) n FROM production_migrations').first()).n,7);assert.equal((await db.prepare("SELECT count(*) n FROM ledger WHERE id=?").bind('test-player:'+operation.key).first()).n,1);}finally{db.close();}
 }catch(error){throw new Error(`${error.stack}\nServer output:\n${log}`);}
 finally{for(const child of processes)if(child.exitCode===null){child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),wait(5000)]);}auth.closeAllConnections();await new Promise(r=>auth.close(r));rmSync(dir,{recursive:true,force:true});}
});
