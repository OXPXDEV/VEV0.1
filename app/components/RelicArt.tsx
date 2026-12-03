'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {CRYSTALS,ESSENCES,uniqueDefinition} from '../../lib/game/relics.mjs';
import {relicRegion} from '../../lib/game/atlas-regions.mjs';
import AtlasItem from './AtlasItem';
export default function RelicArt({kind,id,size=64}:{kind:'crystal'|'essence'|'unique';id:string;size?:number}){useLanguage();
 const definition=kind==='unique'?uniqueDefinition(id):kind==='crystal'?CRYSTALS.find(c=>c.id===id):ESSENCES.find(e=>e.id===id);
 if(!definition)return null;
 const index='crystalIndex' in definition?definition.crystalIndex:definition.index;
 return <AtlasItem src="/art/enchantment-atlas.png" name={definition.name} size={size} rect={relicRegion(kind,index)} atlasWidth={1086} atlasHeight={1448} className="relic-sprite"/>;
}
