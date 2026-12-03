'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {uniqueRewardOdds} from '../../lib/game/unique-chest.mjs';
import {chestItem} from '../../lib/game/chests.mjs';
import {fmt} from '../../lib/game/catalog.mjs';
import ShopItemArt from './ShopItemArt';
export default function UniqueRewardsPreview({settings,compact=false}:{settings:any;compact?:boolean}){useLanguage();
 let odds:any[]=[];try{odds=uniqueRewardOdds(settings);}catch{return <p className="muted">{i18nText("Preencha uma configuração válida para conferir as chances.")}</p>;}
 return <div className={`unique-prize-preview ${compact?'compact':''}`}><p>{i18nText("Uma recompensa por abertura. As chances abaixo já consideram os pesos configurados.")}</p><div>{i18nText(odds.filter(x=>x.chance>0).map(r=>{const range=r.id==='gold'?settings.gold:r.id==='keys'?settings.keys:r.id==='chests'?settings.chests:null,item=range&&r.kind!=='gold'?chestItem(r.kind,range.itemId):null,visual={...r,...(item?{itemId:item.id,family:item.family}:{})};return <article key={r.id}><ShopItemArt item={visual} size={compact?60:84}/><strong>{i18nText(item?.name||r.name)}</strong><b>{i18nText((r.chance*100).toLocaleString(getLocale(),{maximumFractionDigits:3}))}{i18nText("%")}</b>{i18nText(r.exclusive?<><span>{i18nText(r.exclusive.passiveName)}</span><small>{i18nText(r.exclusive.description)} {i18nText(" Também recebe uma passiva existente.")}</small></>:<span>{i18nText(fmt(range.min))}{i18nText("–")}{i18nText(fmt(range.max))} {i18nText(" unidades")}</span>)}</article>;}))}</div></div>;
}
