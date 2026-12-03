'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
export default function OnlinePlayers({count,connected}:{count:number|null;connected:boolean}){useLanguage();
 const ready=connected&&count!==null;
 const label=ready?`${count.toLocaleString(getLocale())} ${count===1?'conexão online':'conexões online'}`:'Contador de conexões online indisponível. Reconectando.';
 return <div className={`online-players${ready?'':' unavailable'}`} role="status" aria-label={i18nText(label)}
  title={i18nText(ready?'Abas conectadas nos últimos 60 segundos. Cada aba conta separadamente, inclusive da mesma conta. Atualizado a cada 20 segundos.':'Aguardando conexão com o servidor.')}>
  <span className="online-players-dot" aria-hidden="true"/>
  <strong aria-hidden="true">{i18nText(ready?count.toLocaleString(getLocale()):'—')}</strong>
  <span className="online-players-label" aria-hidden="true">{i18nText("ONLINE")}</span>
 </div>;
}
