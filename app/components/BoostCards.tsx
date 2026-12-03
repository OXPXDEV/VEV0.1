'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {useEffect,useState} from 'react';
import {boostType,visibleBoosts} from '../../lib/game/boosts.mjs';
import {workingMiners} from '../../lib/game/engine.mjs';
import AdminSelect from './AdminSelect';
import BoostArt from './BoostArt';
export function ActiveBoosts({state}:{state:any}){useLanguage();
 const [now,setNow]=useState(Date.now());useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[]);
 const boosts=visibleBoosts(state,now);if(!boosts.length)return null;
 return <div className="active-boosts" aria-label={i18nText("Bônus ativos")}>{i18nText(boosts.map(b=><div key={b.id} title={i18nText(`${b.name} · ${b.scope}. ${boostType(b.type)?.description}`)} style={{'--boost-color':boostType(b.type)?.color} as any}><BoostArt type={b.type} size={35}/><span><strong>{i18nText(boostType(b.type)?.name)} {i18nText(" +")}{i18nText(b.percent)}{i18nText("%")}</strong><small>{i18nText(b.scope)} {i18nText(" · ")}{i18nText(Math.ceil((b.end-now)/60000))} {i18nText(" min restantes")}</small></span></div>))}</div>;
}
export default function BoostUse({card,state,busy,act}:{card:any;state:any;busy:boolean;act:(a:any,message?:string)=>Promise<any>}){useLanguage();
 const workers=workingMiners(state).filter((m:any)=>m.level<20),[minerId,setMiner]=useState(workers[0]?.id||''),[review,setReview]=useState(false);
 useEffect(()=>{setReview(false);},[card.id]);
 const worker=workers.find((m:any)=>m.id===minerId),valid=card.type!=='xp'||!!worker;
 return <div className="boost-use"><p>{i18nText("Consome 1 carta. Duração em tempo real, inclusive offline. Bônus do mesmo tipo não acumulam no mesmo alvo; bônus pessoal e do servidor somam seus percentuais.")}</p>{i18nText(card.type==='xp'&&<AdminSelect label={i18nText("Minerador que receberá XP")} source="ownedMiner" context={workers} value={minerId} onChange={id=>{setMiner(id);setReview(false);}}><option value="">{i18nText("Escolha um minerador equipado")}</option>{i18nText(workers.map((m:any)=><option key={m.id} value={m.id}>{i18nText(m.name)} {i18nText(" · Nv. ")}{i18nText(m.level)}</option>))}</AdminSelect>)}{i18nText(card.type==='xp'&&!workers.length&&<p role="status">{i18nText("Equipe um minerador abaixo do nível 20 e uma picareta para usar esta carta.")}</p>)}{i18nText(review?<div className="boost-review" role="group" aria-label={i18nText("Confirmar uso do bônus")}><strong>{i18nText("Ativar +")}{i18nText(card.percent)}{i18nText("% de ")}{i18nText(boostType(card.type)?.name)} {i18nText(" por ")}{i18nText(card.minutes)} {i18nText(" min?")}</strong><p>{i18nText(worker&&card.type==='xp'?worker.name:'Todos os mineradores da equipe')}{i18nText(". O tempo continua correndo se sair do jogo.")}</p><button className="button primary full" disabled={busy||!valid} onClick={async()=>{if(await act({type:'activateBoost',boostId:card.id,minerId},'Bônus ativado.'))setReview(false);}}>{i18nText("Consumir 1 carta e ativar")}</button><button className="button secondary full" disabled={busy} onClick={()=>setReview(false)}>{i18nText("Cancelar")}</button></div>:<button className="button primary full" disabled={busy||!valid} onClick={()=>setReview(true)}>{i18nText("Usar carta de bônus")}</button>)}</div>;
}
