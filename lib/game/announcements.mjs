export const ANNOUNCEMENT_KINDS=[['news','Recado'],['update','Atualização'],['maintenance','Manutenção']];
export const ANNOUNCEMENT_PRIORITIES=[['0','Normal'],['1','Importante'],['2','Urgente']];
export const NOTICE_LOCALES=['pt-BR','en','es'];
export class AnnouncementError extends Error {constructor(message,status=400){super(message);this.status=status;}}
const fail=(message,status=400)=>{throw new AnnouncementError(message,status);};
export function validateAnnouncement(input){
 if(!input||!ANNOUNCEMENT_KINDS.some(x=>x[0]===input.kind))fail('Escolha um tipo de aviso válido.');
 if(!Number.isSafeInteger(input.priority)||input.priority<0||input.priority>2)fail('Prioridade inválida.');
 if(typeof input.active!=='boolean')fail('Situação do aviso inválida.');
 if(!Number.isSafeInteger(input.startsAt)||input.startsAt<0||input.startsAt>8640000000000000)fail('Data de início inválida.');
 const endsAt=input.endsAt??null;if(endsAt!==null&&(!Number.isSafeInteger(endsAt)||endsAt<=input.startsAt||endsAt>8640000000000000))fail('O término precisa ser posterior ao início.');
 /** @type {Record<string,{title:string,body:string}>} */
 const content={};for(const locale of NOTICE_LOCALES){
  const value=input.content?.[locale]||{};
  if(value.title!==undefined&&typeof value.title!=='string'||value.body!==undefined&&typeof value.body!=='string')fail('Título e mensagem devem ser textos.');
  const title=(value.title||'').trim(),body=(value.body||'').trim();
  if(title.length>100||body.length>6000||locale==='pt-BR'&&(title.length<3||body.length<3))fail('Preencha o título (3–100) e a mensagem (3–6.000 caracteres) em português.');
  content[locale]={title,body};
 }
 return {kind:input.kind,priority:input.priority,active:input.active,startsAt:input.startsAt,endsAt,content};
}
export function announcementText(item,locale='pt-BR'){
 const base=item.content?.['pt-BR']||{},chosen=item.content?.[locale]||{};return {title:chosen.title||base.title||'',body:chosen.body||base.body||''};
}
export const announcementStatus=(item,now=Date.now())=>!item.active?'Inativo':item.endsAt!==null&&item.endsAt<=now?'Encerrado':item.startsAt>now?'Agendado':'Em exibição';
const schema=[
 'CREATE TABLE IF NOT EXISTS game_announcements(id TEXT PRIMARY KEY NOT NULL,version INTEGER NOT NULL,data TEXT NOT NULL,active INTEGER NOT NULL,starts INTEGER NOT NULL,ends INTEGER,priority INTEGER NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL)',
 'CREATE INDEX IF NOT EXISTS game_announcements_delivery ON game_announcements(active,starts,ends)',
 'CREATE TABLE IF NOT EXISTS announcement_reads(player TEXT NOT NULL,announcement TEXT NOT NULL,version INTEGER NOT NULL,seen INTEGER NOT NULL,PRIMARY KEY(player,announcement,version))',
 'CREATE TABLE IF NOT EXISTS announcement_audit(id TEXT PRIMARY KEY NOT NULL,actor TEXT NOT NULL,subject TEXT NOT NULL,reason TEXT NOT NULL,before_json TEXT NOT NULL,after_json TEXT NOT NULL,created INTEGER NOT NULL)',
];
const initialized=new WeakMap();
export async function ensureAnnouncements(db){if(!initialized.has(db)){const ready=db.batch(schema.map(sql=>db.prepare(sql))).catch(e=>{initialized.delete(db);throw e;});initialized.set(db,ready);}await initialized.get(db);}
const unpack=row=>({...JSON.parse(row.data),id:row.id,version:row.version,createdAt:row.created,updatedAt:row.updated});
export async function publicAnnouncements(db,player,now=Date.now()){
 await ensureAnnouncements(db);
 const rows=await db.prepare('SELECT a.*,r.seen FROM game_announcements a LEFT JOIN announcement_reads r ON r.announcement=a.id AND r.version=a.version AND r.player=? WHERE a.active=1 AND a.starts<=? AND (a.ends IS NULL OR a.ends>?) ORDER BY a.priority DESC,a.updated DESC,a.id LIMIT 100').bind(player,now,now).all();
 return {items:rows.results.map(row=>({...unpack(row),readAt:row.seen??null})),now};
}
export async function acknowledgeAnnouncement(db,player,input,now=Date.now()){
 await ensureAnnouncements(db);if(typeof input?.id!=='string'||!Number.isSafeInteger(input.version)||input.version<1)fail('Aviso ou versão inválida.');
 const row=await db.prepare('SELECT version FROM game_announcements WHERE id=? AND active=1 AND starts<=? AND (ends IS NULL OR ends>?)').bind(input.id,now,now).first();
 if(!row)fail('Este aviso não está mais disponível.',404);if(row.version!==input.version)fail('O aviso foi atualizado. Confira a nova mensagem.',409);
 await db.prepare('INSERT OR IGNORE INTO announcement_reads(player,announcement,version,seen) SELECT ?,id,version,? FROM game_announcements WHERE id=? AND version=? AND active=1 AND starts<=? AND (ends IS NULL OR ends>?)').bind(player,now,input.id,input.version,now,now).run();
 const receipt=await db.prepare('SELECT seen FROM announcement_reads WHERE player=? AND announcement=? AND version=?').bind(player,input.id,input.version).first();
 if(!receipt)fail('O aviso foi atualizado. Confira a nova mensagem.',409);return {id:input.id,version:input.version,readAt:receipt.seen};
}
export async function adminAnnouncementData(db){
 await ensureAnnouncements(db);const [items,audit]=await Promise.all([
  db.prepare('SELECT * FROM game_announcements ORDER BY updated DESC,id LIMIT 500').all(),
  db.prepare('SELECT id,actor,subject,reason,created FROM announcement_audit ORDER BY created DESC LIMIT 30').all(),
 ]);return {items:items.results.map(unpack),audit:audit.results};
}
// Authorization and origin checks live at the API/admin boundary. All values are
// bound parameters, all writes are atomic, and archived notices are retained.
export async function saveAnnouncement(db,actor,input,now=Date.now()){
 await ensureAnnouncements(db);if(typeof input.key!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(input.key))fail('Identificador de operação inválido.');
 const op=`notice:${actor}:${input.key}`;
 const prior=await db.prepare('SELECT subject FROM announcement_audit WHERE id=?').bind(op).first();if(prior)return {...await adminAnnouncementData(db),savedId:prior.subject,replayed:true};
 const reason=typeof input.reason==='string'?input.reason.trim():'';if(reason.length<3||reason.length>300)fail('Informe um motivo de 3 a 300 caracteres para o aviso.');
 if(input.id!==undefined&&(typeof input.id!=='string'||input.id.length>80))fail('Aviso inválido.');
 const previous=input.id?await db.prepare('SELECT * FROM game_announcements WHERE id=?').bind(input.id).first():null;
 if(input.id&&!previous)fail('Aviso não encontrado.',404);
 if(previous&&previous.version!==input.version)fail('Este aviso mudou. Atualize antes de salvar.',409);
 const value=validateAnnouncement(input.notice),id=previous?.id||crypto.randomUUID(),version=(previous?.version||0)+1;
 const total=await db.prepare('SELECT count(*) n FROM game_announcements WHERE id<>?').bind(id).first();if(!previous&&total.n>=500)fail('Limite de 500 avisos atingido. Edite um aviso existente.');
 const active=await db.prepare('SELECT count(*) n FROM game_announcements WHERE active=1 AND id<>? AND (ends IS NULL OR ends>?)').bind(id,now).first();if(value.active&&active.n>=100)fail('Mantenha no máximo 100 avisos ativos. Desative avisos antigos.');
 const statements=[db.prepare(previous?'INSERT INTO transaction_guards(id,ok) VALUES(?,(SELECT version=? FROM game_announcements WHERE id=?))':'INSERT INTO transaction_guards(id,ok) VALUES(?,(SELECT count(*)=0 FROM game_announcements WHERE id=?))').bind(...(previous?[op,previous.version,id]:[op,id]))];
 if(previous)statements.push(db.prepare('UPDATE game_announcements SET version=?,data=?,active=?,starts=?,ends=?,priority=?,updated=? WHERE id=? AND version=?').bind(version,JSON.stringify(value),value.active?1:0,value.startsAt,value.endsAt,value.priority,now,id,previous.version));
 else statements.push(db.prepare('INSERT INTO game_announcements(id,version,data,active,starts,ends,priority,created,updated) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,version,JSON.stringify(value),value.active?1:0,value.startsAt,value.endsAt,value.priority,now,now));
 statements.push(db.prepare('INSERT INTO announcement_audit(id,actor,subject,reason,before_json,after_json,created) VALUES(?,?,?,?,?,?,?)').bind(op,actor,id,reason,JSON.stringify(previous?unpack(previous):null),JSON.stringify({...value,id,version}),now));
 try{await db.batch(statements);}catch{const repeated=await db.prepare('SELECT subject FROM announcement_audit WHERE id=?').bind(op).first();if(repeated)return {...await adminAnnouncementData(db),savedId:repeated.subject,replayed:true};fail('Uma alteração simultânea impediu salvar o aviso. Atualize e tente novamente.',409);}
 return {...await adminAnnouncementData(db),savedId:id};
}
