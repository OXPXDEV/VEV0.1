import {ONLINE_LEASE} from './engine.mjs';
const validTab=tab=>typeof tab==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(tab);
// Each mounted game tab owns a fresh UUID; duplicate tabs are independent.
// Tracking only updates ephemeral presence, never balances, XP or mining rates.
export async function touchOnlineTab(database,player,tab,now=Date.now()){
 if(!validTab(tab))return;
 await database.batch([
  database.prepare('DELETE FROM online_sessions WHERE expires_at<=?').bind(now),
  database.prepare(`INSERT INTO online_sessions(player,session,realm,expires_at)
   SELECT id,?,realm,? FROM players WHERE id=? AND realm=? AND id<>?
   AND coalesce(json_extract(state,'$.adminSuspended'),0)=0
   ON CONFLICT(player,session) DO UPDATE SET expires_at=excluded.expires_at`)
   .bind(tab,now+ONLINE_LEASE,player,'test','test:merchant'),
 ]);
}
export async function closeOnlineTab(database,player,tab,now=Date.now()){
 if(validTab(tab))await database.prepare('DELETE FROM online_sessions WHERE player=? AND session=?').bind(player,tab).run();
 const row=await database.prepare('SELECT count(*) AS count FROM online_sessions WHERE player=? AND realm=? AND expires_at>?').bind(player,'test',now).first();
 return Number(row?.count||0)>0;
}
export async function onlinePlayers(database,now=Date.now()){
 const row=await database.prepare(`SELECT count(*) AS count FROM online_sessions s
  JOIN players p ON p.id=s.player AND p.realm=s.realm
  WHERE s.realm=? AND p.id<>? AND s.expires_at>?
  AND coalesce(json_extract(p.state,'$.adminSuspended'),0)=0`)
  .bind('test','test:merchant',now).first();
 return {onlinePlayers:Number(row?.count||0),onlineUpdatedAt:now};
}
