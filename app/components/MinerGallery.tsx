'use client';
import {useLanguage,t as i18nText,getLocale,matchesText} from '../../lib/i18n/react';
import {useState} from 'react';
import {Search} from 'lucide-react';
import {MINER_APPEARANCES,NEW_MINER_APPEARANCE_START,MINER_APPEARANCE_GROUPS} from '../../lib/game/miner-art.mjs';
import {Sprite} from './MinerSprites';
export default function MinerGallery({reducedEffects=false,standalone=false}:{reducedEffects?:boolean;standalone?:boolean}){useLanguage();
 const [open,setOpen]=useState(false),[filter,setFilter]=useState('all'),[query,setQuery]=useState('');
 const collection=MINER_APPEARANCE_GROUPS.find(group=>group.id===filter)?.appearances||MINER_APPEARANCES;
 const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const looks=collection.filter(look=>matchesText(look.name,query.trim()));
 const content=<>
   <p>{i18nText("Contratos e descobertas podem trazer qualquer um destes visuais. A aparência é independente da raridade e dos atributos.")}</p>
   <div className="miner-gallery-toolbar"><label className="miner-gallery-search"><Search size={18}/><input type="search" aria-label={i18nText("Buscar minerador no catálogo")} placeholder={i18nText("Buscar minerador por nome…")} value={query} onChange={e=>setQuery(e.target.value)}/></label><span role="status">{i18nText(looks.length)} {i18nText(" de ")}{i18nText(MINER_APPEARANCES.length)} {i18nText(" aparências")}</span></div>
   <div className="miner-gallery-filters" role="group" aria-label={i18nText("Filtrar aparências de mineradores")}>
    <button className={`button ${filter==='all'?'primary':'secondary'}`} aria-pressed={filter==='all'} onClick={()=>setFilter('all')}>{i18nText("Todos (")}{i18nText(MINER_APPEARANCES.length)}{i18nText(")")}</button>
    {i18nText(MINER_APPEARANCE_GROUPS.map(group=><button key={group.id} className={`button ${filter===group.id?'primary':'secondary'}`} aria-pressed={filter===group.id} onClick={()=>setFilter(group.id)}>{i18nText(group.label)} {i18nText(" (")}{i18nText(group.appearances.length)}{i18nText(")")}</button>))}
   </div>
   <div className="miner-appearance-grid">{i18nText(looks.map(look=><article key={look.id} data-miner-appearance={look.id}><Sprite skin={look.id} size={130} animated={!reducedEffects}/><strong>{i18nText(look.name)}</strong><small>{i18nText(look.id>=NEW_MINER_APPEARANCE_START?'Nova aparência':look.id<6?'Coleção original':'Coleção anterior')}</small></article>))}</div>
   {i18nText(!looks.length&&<div className="miner-gallery-empty"><p>{i18nText("Nenhum minerador encontrado para esta busca.")}</p><button className="button secondary" onClick={()=>{setQuery('');setFilter('all');}}>{i18nText("Mostrar todos os mineradores")}</button></div>)}
  </>;
 if(standalone)return <section className="miner-gallery miner-catalog panel" aria-label={i18nText("Catálogo de todos os mineradores")}>{i18nText(content)}</section>;
 return <details className="miner-gallery panel" onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary><span>{i18nText("Galeria de mineradores")}</span><strong>{i18nText(MINER_APPEARANCES.length)} {i18nText(" aparências · ")}{i18nText(MINER_APPEARANCES.length-NEW_MINER_APPEARANCE_START)} {i18nText(" novas")}</strong></summary>
  {i18nText(open&&content)}
 </details>;
}
