'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Map,Users,Star,Box,Ticket,Flame,Sparkles,Backpack,Store,ShoppingBag,X,Maximize2,Minimize2,type LucideIcon} from 'lucide-react';

const WINDOWS:Record<string,{title:string;width:number;height:number;icon:LucideIcon}>={
 fishingTeam:{title:'Equipe de pesca',width:1320,height:880,icon:Users},fishingCatalog:{title:'Pescadores',width:1180,height:800,icon:Star},fishingCollection:{title:'Coleção de peixes',width:1280,height:840,icon:Map},fishingForge:{title:'Oficina de varas',width:1280,height:840,icon:Flame},fishingChests:{title:'Baú de Pesca',width:1180,height:840,icon:Box},
 forestExplorer:{title:'Exploração florestal',width:1120,height:740,icon:Map},forestTeam:{title:'Equipe de lenhadores',width:1320,height:880,icon:Users},forestCatalog:{title:'Lenhadores',width:1180,height:800,icon:Star},forestTrees:{title:'Catálogo de árvores',width:1320,height:840,icon:Map},forestForge:{title:'Oficina de machados',width:1280,height:840,icon:Flame},forestChests:{title:'Baú da Floresta',width:1180,height:840,icon:Box},
 mines:{title:'Exploração',width:980,height:630,icon:Map},team:{title:'Equipe',width:1320,height:900,icon:Users},catalog:{title:'Mineradores',width:1420,height:860,icon:Star},chests:{title:'Baús',width:1180,height:880,icon:Box},pass:{title:'Passe de batalha',width:1320,height:840,icon:Ticket},forge:{title:'Forja',width:1280,height:860,icon:Flame},enchant:{title:'Encantamento',width:1280,height:860,icon:Sparkles},inventory:{title:'Inventário',width:1080,height:760,icon:Backpack},shop:{title:'Loja oficial',width:1280,height:860,icon:Store},market:{title:'Mercado',width:1320,height:880,icon:ShoppingBag},
};
export const isGameWindow=(tab:string)=>Object.hasOwn(WINDOWS,tab);
export default function GameWindow({tab,onClose,children}:{tab:string;onClose:()=>void;children:React.ReactNode}){useLanguage();
 const definition=WINDOWS[tab],open=!!definition,titleId=useId(),panel=useRef<HTMLElement>(null),heading=useRef<HTMLHeadingElement>(null),scroll=useRef<HTMLDivElement>(null),close=useRef(onClose),[expanded,setExpanded]=useState(false),[headerHeight,setHeaderHeight]=useState(134);
 close.current=onClose;
 useEffect(()=>{if(!open)return;const header=document.querySelector<HTMLElement>('.game-header');if(!header)return;const measure=()=>setHeaderHeight(Math.ceil(header.getBoundingClientRect().height));measure();const observer=new ResizeObserver(measure);observer.observe(header);return()=>observer.disconnect();},[open]);
 useEffect(()=>{if(!open)return;const previous=document.activeElement as HTMLElement|null,oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
  const escape=(event:KeyboardEvent)=>{if(event.key!=='Escape'||event.defaultPrevented||document.querySelector('.modal-overlay'))return;event.preventDefault();close.current();};document.addEventListener('keydown',escape);
  return()=>{document.body.style.overflow=oldOverflow;document.removeEventListener('keydown',escape);if((!document.activeElement||document.activeElement===document.body)&&previous?.isConnected)previous.focus({preventScroll:true});};
 },[open]);
 useEffect(()=>{if(!open)return;setExpanded(false);scroll.current?.scrollTo({top:0,left:0,behavior:'instant'});heading.current?.focus({preventScroll:true});},[tab,open]);
 if(!definition||typeof document==='undefined')return null;
 const Icon=definition.icon;
 return createPortal(<div className="game-window-overlay" style={{'--game-window-top':`${headerHeight}px`,'--game-window-width':`${definition.width}px`,'--game-window-height':`${definition.height}px`} as React.CSSProperties} onClick={event=>{if(event.target===event.currentTarget&&!document.querySelector('.modal-overlay'))close.current();}}><section ref={panel} className={`game-window game-window--${tab} ${expanded?'expanded':''}`} role="dialog" aria-labelledby={titleId} data-game-window={tab}>
  <header className="game-window-titlebar"><div><span className="game-window-icon"><Icon size={18}/></span><h2 id={titleId} ref={heading} tabIndex={-1}>{i18nText(definition.title)}</h2></div><span className="game-window-live">{i18nText("As três profissões continuam trabalhando")}</span><div className="game-window-controls"><button aria-label={i18nText(expanded?'Restaurar tamanho da janela':'Ampliar janela')} title={i18nText(expanded?'Restaurar tamanho':'Ampliar janela')} onClick={()=>setExpanded(value=>!value)}>{i18nText(expanded?<Minimize2 size={17}/>:<Maximize2 size={17}/>)}</button><button aria-label={i18nText(`Fechar ${definition.title}`)} title={i18nText("Fechar · Esc")} onClick={()=>close.current()}><X size={20}/></button></div></header>
  <div className="game-window-scroll" ref={scroll}>{i18nText(children)}</div>
 </section></div>,document.body);
}
