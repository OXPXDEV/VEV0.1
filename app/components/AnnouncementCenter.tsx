'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Bell,Check,CheckCheck,Clock3,LoaderCircle,Megaphone,Sparkles,Wrench,X} from 'lucide-react';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {ANNOUNCEMENT_KINDS,announcementText} from '../../lib/game/announcements.mjs';
const keyOf=(item:any)=>`${item.id}:${item.version}`;
const icons={news:Megaphone,update:Sparkles,maintenance:Wrench};
export function AnnouncementCard({item,children,locale}:{item:any;children?:React.ReactNode;locale?:string}){
 useLanguage();const text=announcementText(item,locale||getLocale()),Icon=icons[item.kind as keyof typeof icons]||Megaphone;
 return <article className={`announcement-card announcement-${item.kind}`}>
  <div className="announcement-emblem"><Icon size={32}/></div>
  <div className="announcement-meta"><span>{i18nText(ANNOUNCEMENT_KINDS.find(x=>x[0]===item.kind)?.[1])}</span>{item.priority>0&&<strong>{i18nText(item.priority===2?'Urgente':'Importante')}</strong>}</div>
  <h2>{text.title}</h2><p className="announcement-body">{text.body}</p>
  {children}
 </article>;
}
type Receipt={id:string;version:number};
function readOutbox(key:string):Receipt[]{try{const list=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(list)?list.filter(x=>typeof x.id==='string'&&x.id.length<=80&&Number.isSafeInteger(x.version)&&x.version>0).slice(-100):[];}catch{return [];}}
export default function AnnouncementCenter({enabled,userId,blocked}:{enabled:boolean;userId:string;blocked:boolean}){
 useLanguage();const [items,setItems]=useState<any[]>([]),[selected,setSelected]=useState<string|null>(null),[inbox,setInbox]=useState(false),[error,setError]=useState(''),[loading,setLoading]=useState(false),[offlineRead,setOfflineRead]=useState(false),[ready,setReady]=useState(false);
 const queue=useRef<Receipt[]>([]),acknowledged=useRef(new Set<string>()),loadingRef=useRef(false),alive=useRef(false),generation=useRef(0),button=useRef<HTMLButtonElement>(null),panel=useRef<HTMLElement>(null),dismissRef=useRef(()=>{});
 const storageKey=`veio-eterno.notice-reads:${userId}`;
 const store=useCallback(()=>{try{localStorage.setItem(storageKey,JSON.stringify(queue.current));}catch{}},[storageKey]);
 const flush=useCallback(async()=>{
  const epoch=generation.current;
  for(const receipt of queue.current.slice(0,10)){
   try{const r=await fetch('/api/announcements',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'read',...receipt})});if(!alive.current||epoch!==generation.current)return;
    if(r.ok||r.status===404||r.status===409){queue.current=queue.current.filter(x=>keyOf(x)!==keyOf(receipt));store();}else break;
   }catch{break;}
  }
  if(alive.current&&epoch===generation.current)setOfflineRead(queue.current.length>0);
 },[store]);
 const load=useCallback(async()=>{
  if(!enabled||!userId||loadingRef.current)return;loadingRef.current=true;setLoading(true);const epoch=generation.current;
  try{await flush();const r=await fetch('/api/announcements',{cache:'no-store'}),d=await r.json() as any;if(!alive.current||epoch!==generation.current)return;if(!r.ok)throw Error(d.error);
   setItems(d.items.map((x:any)=>({...x,readAt:x.readAt??(acknowledged.current.has(keyOf(x))?Date.now():null)})));setError('');setReady(true);
  }catch{if(alive.current&&epoch===generation.current)setError('Não foi possível carregar os avisos.');}
  finally{if(epoch===generation.current){loadingRef.current=false;if(alive.current)setLoading(false);}}
 },[enabled,userId,flush]);
 useEffect(()=>{
  if(!enabled||!userId)return;alive.current=true;generation.current++;loadingRef.current=false;queue.current=readOutbox(storageKey);acknowledged.current=new Set(queue.current.map(keyOf));setItems([]);setReady(false);setSelected(null);setInbox(false);load();
  const timer=setInterval(()=>{if(!document.hidden)load();},30000),visible=()=>{if(!document.hidden)load();};document.addEventListener('visibilitychange',visible);
  return()=>{alive.current=false;generation.current++;loadingRef.current=false;clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
 },[enabled,userId,storageKey,load]);
 const unread=items.filter(x=>!x.readAt),item=items.find(x=>keyOf(x)===selected),open=enabled&&!blocked&&(inbox||!!item);
 useEffect(()=>{if(selected&&!items.some(x=>keyOf(x)===selected))setSelected(null);},[items,selected]);
 useEffect(()=>{if(enabled&&ready&&!blocked&&!inbox&&!selected&&unread.length)setSelected(keyOf(unread[0]));},[enabled,ready,blocked,inbox,selected,items]);
 const dismiss=()=>{
  if(item&&!item.readAt){const receipt={id:item.id,version:item.version};acknowledged.current.add(keyOf(receipt));if(!queue.current.some(x=>keyOf(x)===selected))queue.current.push(receipt);store();setItems(previous=>previous.map(x=>keyOf(x)===selected?{...x,readAt:Date.now()}:x));flush();}
  setSelected(null);if(!item)setInbox(false);
 };
 dismissRef.current=dismiss;
 useEffect(()=>{
  if(!open)return;const previous=document.activeElement as HTMLElement|null,overflow=document.body.style.overflow;document.body.style.overflow='hidden';panel.current?.focus();
  const keydown=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();dismissRef.current();}if(e.key==='Tab'){
   const nodes=Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),[tabindex="0"]')||[]).filter(x=>x.getClientRects().length);const first=nodes[0],last=nodes[nodes.length-1];
   if(!first){e.preventDefault();return;}if(e.shiftKey&&(document.activeElement===first||document.activeElement===panel.current)){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===panel.current)){e.preventDefault();first.focus();}
  }};document.addEventListener('keydown',keydown,true);
  return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',keydown,true);if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[open]);
 return <>
  <button ref={button} className="announcement-bell" disabled={!enabled||blocked} aria-label={i18nText('Avisos e atualizações')} title={i18nText('Avisos e atualizações')} onClick={()=>{setInbox(true);setSelected(null);load();}}><Bell size={19}/>{unread.length>0&&<span>{unread.length>9?'9+':unread.length}</span>}</button>
  {open&&typeof document!=='undefined'&&createPortal(<div className="modal-overlay announcements-overlay"><section ref={panel} className={`announcement-dialog ${inbox?'with-inbox':''}`} role="dialog" aria-modal="true" aria-label={i18nText('Avisos e atualizações')} tabIndex={-1}>
   <header className="announcement-top"><span><Bell size={16}/>{i18nText('CENTRAL DE AVISOS')}</span><button className="announcement-close" aria-label={i18nText('Fechar aviso')} onClick={dismiss}><X size={21}/></button></header>
   <div className="announcement-layout">
    {inbox&&<nav className="announcement-inbox" aria-label={i18nText('Lista de avisos')}><div className="announcement-inbox-title"><strong>{i18nText('Recados da expedição')}</strong><button aria-label={i18nText('Atualizar avisos')} disabled={loading} onClick={load}><LoaderCircle size={16} className={loading?'spin':''}/></button></div>
     {error&&<p role="status">{i18nText(error)}</p>}{offlineRead&&<p role="status">{i18nText('Leitura pendente de sincronização. Vamos tentar novamente quando a conexão voltar.')}</p>}
     {!items.length&&!loading&&<p>{i18nText('Nenhum aviso ativo no momento.')}</p>}
     {items.map(x=><button key={keyOf(x)} className={selected===keyOf(x)?'selected':''} onClick={()=>setSelected(keyOf(x))}><span>{x.readAt?<CheckCheck size={15}/>:<i/>}{i18nText(ANNOUNCEMENT_KINDS.find(k=>k[0]===x.kind)?.[1])}</span><strong>{announcementText(x,getLocale()).title}</strong><small>{new Date(x.startsAt).toLocaleDateString(getLocale())}</small></button>)}
    </nav>}
    <div className="announcement-reading">{item?<AnnouncementCard item={item}><div className="announcement-date"><Clock3 size={14}/>{new Date(item.startsAt).toLocaleString(getLocale())}</div><button className="button primary full" onClick={dismiss}><Check size={17}/>{i18nText(inbox?'Marcar como lido e voltar':'Li e continuar')}</button>{!inbox&&unread.length>1&&<small className="announcement-more">{i18nText('Há mais recados para você. O próximo aparece ao continuar.')}</small>}</AnnouncementCard>:<div className="announcement-empty"><Megaphone size={45}/><h2>{i18nText('Fique por dentro da expedição.')}</h2><p>{i18nText('Selecione um aviso para ler. Novas mensagens aparecem aqui e no centro da tela enquanto você joga.')}</p></div>}</div>
   </div>
   <footer className="announcement-footer">{i18nText('A mineração continua enquanto você lê.')}</footer>
  </section></div>,document.body)}
 </>;
}
