'use client';
import {useRef,useState} from 'react';
import {Bell,CalendarDays,Eye,Megaphone,Plus,Save} from 'lucide-react';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {ANNOUNCEMENT_KINDS,ANNOUNCEMENT_PRIORITIES,NOTICE_LOCALES,announcementText,announcementStatus,validateAnnouncement} from '../../lib/game/announcements.mjs';
import {adminReason} from '../../lib/game/admin-reason.mjs';
import {AnnouncementCard} from './AnnouncementCenter';
const names:Record<string,string>={'pt-BR':'Português',en:'English',es:'Español'};
const localDate=(at:number)=>{const d=new Date(at);return new Date(at-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
const empty=()=>({id:undefined as string|undefined,version:undefined as number|undefined,kind:'news',priority:0,active:false,start:localDate(Date.now()),end:'',content:Object.fromEntries(NOTICE_LOCALES.map(id=>[id,{title:'',body:''}]))});
export default function AnnouncementManager({data,reason,onData}:{data:any;reason:string;onData:(data:any)=>void}){
 useLanguage();const [form,setForm]=useState(empty),[locale,setLocale]=useState('pt-BR'),[preview,setPreview]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const pending=useRef(false),operation=useRef<{signature:string;key:string}|null>(null);
 const update=(patch:any)=>{setForm(f=>({...f,...patch}));setNotice('');};
 const current=form.content[locale],asNotice=()=>validateAnnouncement({kind:form.kind,priority:form.priority,active:form.active,startsAt:new Date(form.start).getTime(),endsAt:form.end?new Date(form.end).getTime():null,content:form.content});
 const choose=(item:any)=>{setForm({id:item.id,version:item.version,kind:item.kind,priority:item.priority,active:item.active,start:localDate(item.startsAt),end:item.endsAt?localDate(item.endsAt):'',content:structuredClone(item.content)});setError('');setNotice('');setPreview(false);setLocale('pt-BR');operation.current=null;};
 const save=async()=>{
  if(pending.current)return;setError('');try{
   const value=asNotice(),auditReason=adminReason({type:'announcementSave',id:form.id,notice:value,reason}),signature=JSON.stringify({id:form.id,version:form.version,notice:value,reason:auditReason});
   if(operation.current?.signature!==signature)operation.current={signature,key:crypto.randomUUID()};
   pending.current=true;setBusy(true);const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'announcementSave',id:form.id,version:form.version,notice:value,reason:auditReason,key:operation.current.key})}),d=await r.json() as any;if(!r.ok)throw Error(d.error);
   onData(d.announcements);const saved=d.announcements.items.find((x:any)=>x.id===d.announcements.savedId);if(saved)choose(saved);operation.current=null;setNotice(value.active?'Aviso salvo. Ele será exibido durante o período configurado.':'Rascunho salvo. Ative o aviso quando estiver pronto.');
  }catch(e:any){setError(e.message);}finally{pending.current=false;setBusy(false);}
 };
 return <div className="announcement-manager">
  <div className="info-banner"><Bell size={21}/><span>{i18nText('Avisos aparecem ao entrar e durante o jogo, com verificação a cada 30 segundos. Cada versão é mostrada automaticamente uma vez por conta.')}</span></div>
  {error&&<p className="admin-message error" role="alert">{i18nText(error)}</p>}{notice&&<p className="admin-message success" role="status">{i18nText(notice)}</p>}
  <div className="announcement-manager-grid">
   <section className="admin-panel announcement-list"><div className="panel-title"><h2>{i18nText('Seus avisos')}</h2><button className="button secondary" disabled={busy} onClick={()=>{setForm(empty());setError('');setNotice('');setPreview(false);operation.current=null;}}><Plus size={16}/>{i18nText('Novo aviso')}</button></div>
    {!data?.items?.length&&<p className="muted">{i18nText('Crie o primeiro recado para os jogadores.')}</p>}
    {(data?.items||[]).map((item:any)=><button className={`announcement-admin-row ${form.id===item.id?'selected':''}`} key={item.id} disabled={busy} onClick={()=>choose(item)}><span><Megaphone size={18}/><strong>{announcementText(item,getLocale()).title}</strong></span><small>{i18nText(announcementStatus(item))} · {i18nText(ANNOUNCEMENT_KINDS.find(x=>x[0]===item.kind)?.[1])} · v{item.version}</small><span className="announcement-row-excerpt">{announcementText(item,getLocale()).body}</span></button>)}
   </section>
   <form className="admin-panel announcement-editor" noValidate onSubmit={e=>{e.preventDefault();save();}}><h2>{i18nText(form.id?'Editar aviso':'Criar aviso')}</h2><p>{i18nText('Mensagens para todos os jogadores. Desative para retirar da exibição sem apagar o histórico.')}</p>
    <fieldset disabled={busy}>
     <div className="admin-form-grid"><label className="admin-field"><span>{i18nText('Tipo de aviso')}</span><select value={form.kind} onChange={e=>update({kind:e.target.value})}>{ANNOUNCEMENT_KINDS.map(([id,label])=><option key={id} value={id}>{i18nText(label)}</option>)}</select></label><label className="admin-field"><span>{i18nText('Prioridade')}</span><select value={form.priority} onChange={e=>update({priority:Number(e.target.value)})}>{ANNOUNCEMENT_PRIORITIES.map(([id,label])=><option value={id} key={id}>{i18nText(label)}</option>)}</select></label></div>
     <div className="announcement-language-tabs" role="tablist" aria-label={i18nText('Idioma da mensagem')}>{NOTICE_LOCALES.map(id=><button role="tab" type="button" aria-selected={locale===id} key={id} onClick={()=>setLocale(id)}>{names[id]}</button>)}</div>
     <p className="muted small">{i18nText('Português é obrigatório. Inglês e espanhol são opcionais; campos vazios usam o texto em português.')}</p>
     <label className="admin-field"><span>{i18nText('Título do aviso')}</span><input value={current.title} maxLength={100} onChange={e=>update({content:{...form.content,[locale]:{...current,title:e.target.value}}})}/></label>
     <label className="admin-field"><span>{i18nText('Mensagem para os jogadores')}</span><textarea rows={8} maxLength={6000} value={current.body} onChange={e=>update({content:{...form.content,[locale]:{...current,body:e.target.value}}})}/></label>
     <div className="admin-form-grid"><label className="admin-field"><span><CalendarDays size={14}/> {i18nText('Exibir a partir de')}</span><input type="datetime-local" value={form.start} onChange={e=>update({start:e.target.value})}/></label><label className="admin-field"><span>{i18nText('Exibir até (opcional)')}</span><input type="datetime-local" value={form.end} onChange={e=>update({end:e.target.value})}/></label></div>
     <small className="muted">{i18nText('As datas usam o fuso horário deste navegador.')}</small>
     <label className="admin-checkbox"><input type="checkbox" checked={form.active} onChange={e=>update({active:e.target.checked})}/>{i18nText('Aviso ativo para os jogadores')}</label>
     {form.id&&<p className="announcement-edit-warning">{i18nText('Salvar uma edição cria uma nova versão. Se estiver ativo, todos os jogadores poderão receber o aviso novamente.')}</p>}
     <div className="announcement-editor-actions"><button className="button secondary" type="button" onClick={()=>{try{asNotice();setError('');setPreview(!preview);}catch(e:any){setError(e.message);}}}><Eye size={16}/>{i18nText('Prévia do aviso')}</button><button className="button primary" type="submit"><Save size={16}/>{i18nText(busy?'Salvando aviso…':'Salvar aviso')}</button></div>
    </fieldset>
    {preview&&<div className="announcement-preview"><AnnouncementCard item={{...form,startsAt:new Date(form.start).getTime()}} locale={locale}/></div>}
   </form>
  </div>
  <section className="admin-panel"><h2>{i18nText('Histórico dos avisos')}</h2>{(data?.audit||[]).map((a:any)=><p key={a.id}><strong>{a.reason}</strong><small className="muted"> · {new Date(a.created).toLocaleString(getLocale())} · {a.actor}</small></p>)}</section>
 </div>;
}
