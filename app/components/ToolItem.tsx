'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {exclusivePickaxe} from '../../lib/game/exclusives.mjs';
import {TOOLS,fmt} from '../../lib/game/catalog.mjs';
import {essenceDescription,toolDefinition,ESSENCES,traitDescription} from '../../lib/game/relics.mjs';
import RelicArt from './RelicArt';
export function PickaxeIcon({tier=0,size=64,item}:{tier?:number;size?:number;item?:any}){useLanguage();
 if(item?.exclusiveId){const def=exclusivePickaxe(item.exclusiveId)!;return <i role="img" aria-label={i18nText(`${def.name} em pixel art`)} className="exclusive-pickaxe-art" style={{width:size,height:size,backgroundImage:'url(/art/exclusive-pickaxes-atlas.png)',backgroundSize:'400% 133.3333%',backgroundPosition:`${def.index*100/3}% 50%`}}/>;}
 if(item?.uniqueId)return <RelicArt kind="unique" id={item.uniqueId} size={size}/>;
 const col=tier%5,row=Math.floor(tier/5);
 return <i role="img" aria-label={i18nText(`${TOOLS[tier].name} em pixel art`)} className="pickaxe-sprite" style={{width:size,height:size,backgroundImage:'url(/art/pickaxes-atlas-v2.png)',backgroundSize:'500% 400%',backgroundPosition:`${col*25}% ${row*100/3}%`}}/>;
}
export default function ToolItem({item,onChoose,label,disabled=false,compact=false}:{item:any;onChoose?:()=>void;label?:string;disabled?:boolean;compact?:boolean}){useLanguage();
 const tool:any=toolDefinition(item);return <article className={`pickaxe-item ${compact?'compact':''} ${item.uniqueId?'unique-item':''}`} data-tool-id={item.id}>
  <div className="pickaxe-art"><PickaxeIcon tier={item.tier} item={item} size={compact?42:82}/></div><div className="pickaxe-info"><h3>{i18nText(tool.name)}</h3><span>{i18nText(fmt(tool.power))} {i18nText(" de força · T")}{i18nText(item.tier+1)}{i18nText(item.uniqueId?' · Única':'')}</span><div className="tool-enchant-slots" aria-label={i18nText(`${item.slots||1} slots de encantamento`)}>{i18nText(Array.from({length:item.slots||1},(_,slot)=>{const e=ESSENCES.find(e=>item.enchantments?.some((x:any)=>x.slot===slot&&x.essence===e.id));return <span key={slot} title={i18nText(e?`${e.name}: ${essenceDescription(e)}`:'Slot vazio')} className={e?'filled':''} style={{borderColor:e?.color,color:e?.color}}>{i18nText(e?'◆':'◇')}</span>;}))}<small>{i18nText(item.enchantments?.length||0)}{i18nText("/")}{i18nText(item.slots||1)} {i18nText(" encantamentos")}</small></div>{i18nText(item.uniqueId&&<p className="unique-passive">{i18nText(traitDescription(tool.trait))} {i18nText(" +")}{i18nText((tool.bonus*100).toFixed(1))}{i18nText("%")}</p>)}{i18nText(tool.exclusivePassive&&<p className="unique-passive exclusive-passive-text"><strong>{i18nText(tool.exclusivePassive.passiveName)}</strong> {i18nText(" · ")}{i18nText(tool.exclusivePassive.description)}</p>)}<small title={i18nText(item.id)}>{i18nText("Item ")}{i18nText(item.id)}</small><p className={item.equippedBy?'equipped':'available'}>{i18nText(item.equippedBy?`Equipada em ${item.holderName}`:'Disponível no inventário')}</p></div>
  {i18nText(onChoose&&<button className="button secondary" disabled={disabled} onClick={onChoose}>{i18nText(label||'Equipar picareta')}</button>)}
 </article>;
}
