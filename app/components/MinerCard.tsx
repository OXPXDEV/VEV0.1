'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {exclusiveMiner} from '../../lib/game/exclusives.mjs';
import {Sprite} from './MinerSprites';
import ToolItem from './ToolItem';
import {equippedTool} from '../../lib/game/relics.mjs';
import {effectiveStats} from '../../lib/game/engine.mjs';
import {RARITIES,PASSIVES,TOOLS,xpThreshold,fmt} from '../../lib/game/catalog.mjs';
export default function MinerCard({miner:m,onDetails,onEquip,onTool,busy=false}:{miner:any;onDetails:()=>void;onEquip?:()=>void;onTool?:()=>void;busy?:boolean}){useLanguage();
 const rarity=RARITIES[m.rarity],stats:Record<string,number>=effectiveStats(m),start=xpThreshold(m.level),next=xpThreshold(Math.min(20,m.level+1));
 return <article className="collectible-miner" style={{'--rarity':rarity.color} as any}>
  <button className="card-portrait" onClick={onDetails} aria-label={i18nText(`Detalhes de ${m.name}`)}><Sprite skin={m.skin} size={155}/><span className="card-level">{i18nText("NV ")}{i18nText(m.level)}</span><span className="card-rarity">{i18nText(rarity.name)}</span></button>
  <div className="card-info"><h3>{i18nText(m.name)}</h3><span className="card-duty">{i18nText(m.listed?'Anunciado no mercado':m.active?'Equipado na equipe':'Na coleção')}</span>
   <dl className="card-attributes">{i18nText([['strength','Força'],['speed','Velocidade'],['luck','Sorte'],['efficiency','Eficiência']].map(([key,label])=><div key={key}><dt>{i18nText(label)}</dt><dd>{i18nText(stats[key].toFixed(2))}{i18nText(key==='luck'?'%':'×')}</dd></div>))}</dl>
   <div className="card-passive"><strong>{i18nText(PASSIVES[m.passive].name)}</strong><p>{i18nText(PASSIVES[m.passive].description)}</p></div>
   {i18nText(exclusiveMiner(m.exclusiveId)&&<div className="card-passive exclusive-passive"><strong>{i18nText(exclusiveMiner(m.exclusiveId)!.passiveName)} {i18nText(" · Exclusiva")}</strong><p>{i18nText(exclusiveMiner(m.exclusiveId)!.description)}</p></div>)}<div className="card-xp"><span>{i18nText("Nível ")}{i18nText(m.level)} {i18nText(" / 20")}</span><span>{i18nText(m.level===20?'MÁXIMO':`${fmt(m.xp)} / ${next} XP`)}</span></div><div className="progress green"><i style={{width:`${m.level===20?100:Math.min(100,(m.xp-start)/(next-start)*100)}%`}}/></div>
   <div className="card-pickaxe">{i18nText(m.tool===null?<p className="card-tool">{i18nText("Sem picareta equipada")}</p>:<ToolItem compact item={{...equippedTool(m),equippedBy:m.id,holderName:m.name}}/>)}<button className="text-button" disabled={busy||m.listed} onClick={onTool||onDetails}>{i18nText(m.tool===null?'Equipar picareta':'Trocar picareta')}</button></div>
   <div className="card-actions"><button className="button secondary" onClick={onDetails}>{i18nText("Informações")}</button>{i18nText(onEquip&&<button className="button primary" disabled={busy||m.listed} onClick={onEquip}>{i18nText(m.active?'Ver na equipe':'Equipar')}</button>)}</div>
  </div>
 </article>;
}
